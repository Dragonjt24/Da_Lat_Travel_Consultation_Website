from datetime import UTC, datetime, timedelta
from hashlib import sha256
from uuid import UUID

from app.core.jwt import (
    TokenError,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
)
from app.core.security import hash_password, verify_password
from app.models import Account, AccountRole, RefreshTokenSession, Tourist
from app.repositories.auth import AuthRepository
from app.services.exceptions import ConflictError, UnauthorizedError


class AuthService:
    def __init__(self, repository: AuthRepository) -> None:
        self.repository = repository

    def register_tourist(self, email: str, password: str, full_name: str) -> Account:
        email = email.lower()
        if self.repository.account_by_email(email):
            raise ConflictError("Email is already registered")
        account = Account(email=email, password_hash=hash_password(password), status="ACTIVE")
        self.repository.add(account)
        self.repository.flush()
        role = self.repository.role("TOURIST")
        if role is None:
            raise ConflictError("TOURIST role is not configured")
        self.repository.add(AccountRole(account=account, role=role))
        self.repository.add(Tourist(account=account, full_name=full_name))
        self.repository.flush()
        return account

    def login(self, email: str, password: str):
        account = self.repository.account_by_email(email.lower())
        if account is None or account.status != "ACTIVE" or (account.locked_until and account.locked_until > datetime.now(UTC)):
            raise UnauthorizedError("Invalid credentials")
        if not verify_password(password, account.password_hash):
            account.failed_login_count += 1
            if account.failed_login_count >= 5:
                account.status = "LOCKED"
            self.repository.flush()
            raise UnauthorizedError("Invalid credentials")
        account.failed_login_count = 0
        account.last_login_at = datetime.now(UTC)
        session = RefreshTokenSession(account=account, token_hash="pending", expires_at=datetime.now(UTC) + timedelta(days=30))
        self.repository.add(session)
        self.repository.flush()
        refresh = create_refresh_token(account.id, session.id, account.token_version)
        session.token_hash = sha256(refresh.encode()).hexdigest()
        self.repository.flush()
        return create_access_token(account.id, {r.name for r in account.roles}), refresh

    def refresh(self, token: str):
        try:
            payload = decode_refresh_token(token)
            session = self.repository.refresh(UUID(payload["sid"]))
            account = self.repository.account(UUID(payload["sub"]))
        except (TokenError, ValueError):
            raise UnauthorizedError("Invalid refresh token") from None
        if account is None or session is None or session.revoked_at or session.expires_at <= datetime.now(UTC) or session.token_hash != sha256(token.encode()).hexdigest() or int(payload.get("ver", -1)) != account.token_version:
            raise UnauthorizedError("Invalid refresh token")
        session.revoked_at = datetime.now(UTC)
        replacement = RefreshTokenSession(account=account, token_hash="pending", expires_at=datetime.now(UTC) + timedelta(days=30))
        self.repository.add(replacement)
        self.repository.flush()
        new_token = create_refresh_token(account.id, replacement.id, account.token_version)
        replacement.token_hash = sha256(new_token.encode()).hexdigest()
        session.replaced_by = replacement.id
        self.repository.flush()
        return create_access_token(account.id, {r.name for r in account.roles}), new_token

    def logout(self, token: str) -> None:
        try:
            payload = decode_refresh_token(token)
            session = self.repository.refresh(UUID(payload["sid"]))
        except (TokenError, ValueError):
            raise UnauthorizedError("Invalid refresh token") from None
        if session is None or session.revoked_at:
            raise UnauthorizedError("Invalid refresh token")
        session.revoked_at = datetime.now(UTC)
        self.repository.flush()

    def current_user(self, account_id: UUID) -> Account:
        account = self.repository.account(account_id)
        if account is None or account.status != "ACTIVE":
            raise UnauthorizedError("Account is unavailable")
        return account

    def change_password(self, account_id: UUID, current: str, new: str) -> None:
        account = self.current_user(account_id)
        if not verify_password(current, account.password_hash):
            raise UnauthorizedError("Invalid credentials")
        account.password_hash = hash_password(new)
        account.token_version += 1
        self.repository.flush()
