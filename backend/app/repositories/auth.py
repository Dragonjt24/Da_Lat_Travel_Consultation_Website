from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Account,
    AccountRole,
    Administrator,
    AuditLog,
    RefreshTokenSession,
    Role,
    Supplier,
    Tourist,
)


class AuthRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def account_by_email(self, email: str) -> Account | None:
        stmt = (
            select(Account)
            .where(Account.email == email.lower())
            .options(
                selectinload(Account.roles),
                selectinload(Account.tourist),
                selectinload(Account.supplier),
                selectinload(Account.administrator),
            )
        )
        return self.db.scalar(stmt)

    def account(self, account_id: UUID) -> Account | None:
        stmt = (
            select(Account)
            .where(Account.id == account_id)
            .options(
                selectinload(Account.roles),
                selectinload(Account.tourist),
                selectinload(Account.supplier),
                selectinload(Account.administrator),
            )
        )
        return self.db.scalar(stmt)

    def role(self, name: str) -> Role | None:
        return self.db.scalar(select(Role).where(Role.name == name))

    def ensure_role(self, name: str) -> Role:
        existing = self.role(name)
        if existing:
            return existing
        role = Role(name=name)
        self.db.add(role)
        self.db.flush()
        return role

    def admin_count(self) -> int:
        return int(self.db.scalar(select(func.count()).select_from(Administrator)) or 0)

    def refresh(self, session_id: UUID) -> RefreshTokenSession | None:
        return self.db.get(RefreshTokenSession, session_id)

    def add(self, entity: object) -> None:
        self.db.add(entity)

    def log_audit(
        self,
        actor_account_id: UUID | None,
        action: str,
        target_type: str,
        target_id: str | None = None,
        metadata_json: dict | None = None,
    ) -> None:
        self.db.add(
            AuditLog(
                actor_account_id=actor_account_id,
                action=action,
                target_type=target_type,
                target_id=target_id,
                metadata_json=metadata_json,
            )
        )

    def flush(self) -> None:
        self.db.flush()
