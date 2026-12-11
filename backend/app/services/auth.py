import secrets
from datetime import UTC, datetime, timedelta
from hashlib import sha256
from uuid import UUID

from app.core.config import settings
from app.core.jwt import (
    TokenError,
    create_access_token,
    create_refresh_token,
    decode_token,
)
from app.core.security import hash_password, verify_password
from app.models import (
    Account,
    AccountRole,
    Administrator,
    RefreshTokenSession,
    Supplier,
    Tourist,
)
from app.repositories.auth import AuthRepository
from app.schemas.auth import (
    AccountResponse,
    AdminBootstrapRequest,
    AdminCreateAccountRequest,
    BootstrapStatusResponse,
    ProfileUpdateRequest,
    StarterAccountHint,
    StarterBootstrapRequest,
    SupplierRegisterRequest,
)
from app.services.exceptions import ConflictError, ForbiddenError, UnauthorizedError


class AuthService:
    def __init__(self, repository: AuthRepository) -> None:
        self.repository = repository

    def to_account_response(self, account: Account) -> AccountResponse:
        full_name = None
        phone = None
        address = None
        language = None
        supplier_status = None
        if account.tourist:
            full_name = account.tourist.full_name
            phone = account.tourist.phone
            address = account.tourist.address
            language = account.tourist.language
        elif account.supplier:
            full_name = account.supplier.name
            phone = account.supplier.phone
            supplier_status = account.supplier.status
        elif account.administrator:
            full_name = account.administrator.full_name

        return AccountResponse(
            id=account.id,
            email=account.email,
            status=account.status,
            roles=sorted({r.name for r in account.roles}),
            full_name=full_name,
            phone=phone,
            address=address,
            language=language,
            supplier_status=supplier_status,
            created_at=account.created_at,
        )

    def register_tourist(self, email: str, password: str, full_name: str, phone: str | None = None) -> Account:
        normalized_email = email.strip().lower()
        if self.repository.account_by_email(normalized_email):
            raise ConflictError("Email đã được đăng ký")

        account = Account(
            email=normalized_email,
            password_hash=hash_password(password),
            status="ACTIVE",
        )
        self.repository.add(account)
        self.repository.flush()

        role = self.repository.ensure_role("TOURIST")
        self.repository.add(AccountRole(account_id=account.id, role_id=role.id))
        self.repository.add(
            Tourist(account_id=account.id, full_name=full_name.strip(), phone=phone)
        )
        self.repository.flush()
        return self.repository.account(account.id) or account

    def register_supplier(self, payload: SupplierRegisterRequest) -> Account:
        normalized_email = payload.email.strip().lower()
        if self.repository.account_by_email(normalized_email):
            raise ConflictError("Email đã được đăng ký")

        account = Account(
            email=normalized_email,
            password_hash=hash_password(payload.password),
            status="ACTIVE",
        )
        self.repository.add(account)
        self.repository.flush()

        role = self.repository.ensure_role("SUPPLIER")
        self.repository.add(AccountRole(account_id=account.id, role_id=role.id))
        supplier = Supplier(
            account_id=account.id,
            name=payload.business_name.strip(),
            contact_email=str(payload.contact_email or normalized_email),
            phone=payload.phone,
            description=payload.description,
            website_url=payload.website_url,
            business_type_id=payload.business_type_id,
            status="PENDING",
        )
        self.repository.add(supplier)
        self.repository.log_audit(
            actor_account_id=account.id,
            action="SUPPLIER_REGISTERED",
            target_type="supplier",
            target_id=str(account.id),
            metadata_json={"business_name": supplier.name},
        )
        self.repository.flush()
        return self.repository.account(account.id) or account

    def bootstrap_admin(self, payload: AdminBootstrapRequest) -> Account:
        configured_secret = settings.ADMIN_BOOTSTRAP_SECRET.strip()
        if not configured_secret:
            raise ForbiddenError("ADMIN_BOOTSTRAP_SECRET chưa được cấu hình trên máy chủ")
        if not secrets.compare_digest(payload.bootstrap_secret, configured_secret):
            raise ForbiddenError("Mã bootstrap quản trị không hợp lệ")
        if self.repository.admin_count() > 0:
            raise ConflictError("Quản trị viên đầu tiên đã tồn tại; không thể bootstrap thêm")

        normalized_email = payload.email.strip().lower()
        if self.repository.account_by_email(normalized_email):
            raise ConflictError("Email đã được đăng ký")

        account = Account(
            email=normalized_email,
            password_hash=hash_password(payload.password),
            status="ACTIVE",
        )
        self.repository.add(account)
        self.repository.flush()

        role = self.repository.ensure_role("ADMIN")
        self.repository.add(AccountRole(account_id=account.id, role_id=role.id))
        self.repository.add(Administrator(account_id=account.id, full_name=payload.full_name.strip()))
        self.repository.log_audit(
            actor_account_id=account.id,
            action="ADMIN_BOOTSTRAPPED",
            target_type="administrator",
            target_id=str(account.id),
        )
        self.repository.flush()
        return self.repository.account(account.id) or account

    def bootstrap_status(self) -> BootstrapStatusResponse:
        admin_email = settings.SEED_ADMIN_EMAIL.strip().lower() or "admin@dalattravel.local"
        sup_email = settings.SEED_SUPPLIER_EMAIL.strip().lower() or "supplier@dalattravel.local"
        tou_email = settings.SEED_TOURIST_EMAIL.strip().lower() or "tourist@dalattravel.local"
        return BootstrapStatusResponse(
            has_admin=self.repository.admin_count() > 0,
            requires_secret=bool(settings.ADMIN_BOOTSTRAP_SECRET.strip()),
            accounts=[
                StarterAccountHint(
                    role="ADMIN",
                    email=admin_email,
                    exists=self.repository.account_by_email(admin_email) is not None,
                ),
                StarterAccountHint(
                    role="SUPPLIER",
                    email=sup_email,
                    exists=self.repository.account_by_email(sup_email) is not None,
                ),
                StarterAccountHint(
                    role="TOURIST",
                    email=tou_email,
                    exists=self.repository.account_by_email(tou_email) is not None,
                ),
            ],
        )

    def bootstrap_starter_accounts(self, payload: StarterBootstrapRequest) -> list[Account]:
        configured_secret = settings.ADMIN_BOOTSTRAP_SECRET.strip()
        if configured_secret:
            provided = payload.bootstrap_secret or ""
            if not secrets.compare_digest(provided, configured_secret):
                raise ForbiddenError("Mã bootstrap quản trị không hợp lệ")
        if self.repository.admin_count() > 0:
            raise ConflictError("Hệ thống đã được khởi tạo tài khoản quản trị trước đó")

        hashed = hash_password(payload.password)
        created: list[Account] = []

        # 1. Admin account
        admin_email = payload.admin_email.strip().lower()
        if self.repository.account_by_email(admin_email):
            raise ConflictError(f"Email {admin_email} đã tồn tại")
        admin_acc = Account(email=admin_email, password_hash=hashed, status="ACTIVE")
        self.repository.add(admin_acc)
        self.repository.flush()
        admin_role = self.repository.ensure_role("ADMIN")
        self.repository.add(AccountRole(account_id=admin_acc.id, role_id=admin_role.id))
        self.repository.add(Administrator(account_id=admin_acc.id, full_name="Quản trị viên DaLatTravel"))

        # 2. Approved Supplier account
        sup_email = payload.supplier_email.strip().lower()
        if sup_email != admin_email and self.repository.account_by_email(sup_email) is None:
            sup_acc = Account(email=sup_email, password_hash=hashed, status="ACTIVE")
            self.repository.add(sup_acc)
            self.repository.flush()
            sup_role = self.repository.ensure_role("SUPPLIER")
            self.repository.add(AccountRole(account_id=sup_acc.id, role_id=sup_role.id))
            self.repository.add(
                Supplier(
                    account_id=sup_acc.id,
                    name="Dalat Pine Heritage Partner",
                    contact_email=sup_email,
                    phone="02633822342",
                    description="Tài khoản nhà cung cấp dịch vụ du lịch Đà Lạt.",
                    status="APPROVED",
                )
            )
            created.append(sup_acc)

        # 3. Tourist account
        tou_email = payload.tourist_email.strip().lower()
        if tou_email not in {admin_email, sup_email} and self.repository.account_by_email(tou_email) is None:
            tou_acc = Account(email=tou_email, password_hash=hashed, status="ACTIVE")
            self.repository.add(tou_acc)
            self.repository.flush()
            tou_role = self.repository.ensure_role("TOURIST")
            self.repository.add(AccountRole(account_id=tou_acc.id, role_id=tou_role.id))
            self.repository.add(
                Tourist(account_id=tou_acc.id, full_name="Du khách Đà Lạt", language="vi")
            )
            created.append(tou_acc)

        self.repository.log_audit(
            actor_account_id=admin_acc.id,
            action="STARTER_ACCOUNTS_BOOTSTRAPPED",
            target_type="account",
            target_id=str(admin_acc.id),
            metadata_json={"emails": [admin_email, sup_email, tou_email]},
        )
        self.repository.flush()
        return [self.repository.account(a.id) or a for a in [admin_acc, *created]]

    def admin_create_account(
        self, payload: AdminCreateAccountRequest, actor_admin_id: UUID
    ) -> Account:
        normalized_email = payload.email.strip().lower()
        if self.repository.account_by_email(normalized_email):
            raise ConflictError("Email đã được đăng ký")

        account = Account(
            email=normalized_email,
            password_hash=hash_password(payload.password),
            status="ACTIVE",
        )
        self.repository.add(account)
        self.repository.flush()

        role = self.repository.ensure_role(payload.role)
        self.repository.add(AccountRole(account_id=account.id, role_id=role.id))
        if payload.role == "ADMIN":
            self.repository.add(Administrator(account_id=account.id, full_name=payload.full_name.strip()))
        elif payload.role == "SUPPLIER":
            self.repository.add(
                Supplier(
                    account_id=account.id,
                    name=payload.full_name.strip(),
                    contact_email=normalized_email,
                    phone=payload.phone,
                    status="APPROVED",
                )
            )
        else:
            self.repository.add(
                Tourist(
                    account_id=account.id,
                    full_name=payload.full_name.strip(),
                    phone=payload.phone,
                    language="vi",
                )
            )

        self.repository.log_audit(
            actor_account_id=actor_admin_id,
            action="ADMIN_CREATED_ACCOUNT",
            target_type="account",
            target_id=str(account.id),
            metadata_json={"email": normalized_email, "role": payload.role},
        )
        self.repository.flush()
        return self.repository.account(account.id) or account

    def login(self, email: str, password: str) -> tuple[str, str]:
        account = self.repository.account_by_email(email.strip().lower())
        now = datetime.now(UTC)
        if account is None or account.status != "ACTIVE":
            raise UnauthorizedError("Email hoặc mật khẩu không chính xác")
        if account.locked_until and account.locked_until > now:
            raise UnauthorizedError("Tài khoản tạm thời bị khóa do đăng nhập sai nhiều lần")

        if not verify_password(password, account.password_hash):
            account.failed_login_count += 1
            if account.failed_login_count >= 5:
                account.locked_until = now + timedelta(minutes=15)
            self.repository.flush()
            raise UnauthorizedError("Email hoặc mật khẩu không chính xác")

        account.failed_login_count = 0
        account.locked_until = None
        account.last_login_at = now

        session = RefreshTokenSession(
            account_id=account.id,
            token_hash="pending",
            expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )
        self.repository.add(session)
        self.repository.flush()

        refresh_token = create_refresh_token(account.id, session.id, account.token_version)
        session.token_hash = sha256(refresh_token.encode()).hexdigest()
        self.repository.flush()

        access_token = create_access_token(
            account.id, {r.name for r in account.roles}, account.token_version
        )
        return access_token, refresh_token

    def refresh(self, token: str) -> tuple[str, str]:
        try:
            payload = decode_token(token, "refresh")
            session = self.repository.refresh(UUID(str(payload["sid"])))
            account = self.repository.account(UUID(str(payload["sub"])))
        except (TokenError, ValueError, KeyError):
            raise UnauthorizedError("Refresh token không hợp lệ") from None

        now = datetime.now(UTC)
        if (
            account is None
            or account.status != "ACTIVE"
            or session is None
            or session.revoked_at is not None
            or session.expires_at <= now
            or session.token_hash != sha256(token.encode()).hexdigest()
            or int(payload.get("ver", -1)) != account.token_version
        ):
            raise UnauthorizedError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn")

        session.revoked_at = now
        replacement = RefreshTokenSession(
            account_id=account.id,
            token_hash="pending",
            expires_at=now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        )
        self.repository.add(replacement)
        self.repository.flush()

        new_refresh = create_refresh_token(account.id, replacement.id, account.token_version)
        replacement.token_hash = sha256(new_refresh.encode()).hexdigest()
        session.replaced_by = replacement.id
        self.repository.flush()

        access_token = create_access_token(
            account.id, {r.name for r in account.roles}, account.token_version
        )
        return access_token, new_refresh

    def logout(self, token: str) -> None:
        try:
            payload = decode_token(token, "refresh")
            session = self.repository.refresh(UUID(str(payload["sid"])))
        except (TokenError, ValueError, KeyError):
            raise UnauthorizedError("Refresh token không hợp lệ") from None

        if session is None or session.revoked_at is not None:
            raise UnauthorizedError("Phiên đăng nhập đã kết thúc")
        session.revoked_at = datetime.now(UTC)
        self.repository.flush()

    def current_user(self, account_id: UUID) -> Account:
        account = self.repository.account(account_id)
        if account is None or account.status != "ACTIVE":
            raise UnauthorizedError("Tài khoản không khả dụng")
        return account

    def update_profile(self, account_id: UUID, payload: ProfileUpdateRequest) -> Account:
        account = self.current_user(account_id)
        if account.tourist:
            if payload.full_name is not None:
                account.tourist.full_name = payload.full_name.strip()
            if payload.phone is not None:
                account.tourist.phone = payload.phone
            if payload.address is not None:
                account.tourist.address = payload.address
            if payload.language is not None:
                account.tourist.language = payload.language
            if payload.avatar_url is not None:
                account.tourist.avatar_url = payload.avatar_url
        elif account.supplier:
            if payload.full_name is not None:
                account.supplier.name = payload.full_name.strip()
            if payload.phone is not None:
                account.supplier.phone = payload.phone
        elif account.administrator and payload.full_name is not None:
            account.administrator.full_name = payload.full_name.strip()
        self.repository.flush()
        return self.current_user(account_id)

    def change_password(self, account_id: UUID, current_password: str, new_password: str) -> None:
        account = self.current_user(account_id)
        if not verify_password(current_password, account.password_hash):
            raise UnauthorizedError("Mật khẩu hiện tại không chính xác")
        account.password_hash = hash_password(new_password)
        account.token_version += 1
        self.repository.flush()
