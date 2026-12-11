from typing import Protocol
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Account, RefreshTokenSession, Role


class AuthRepository(Protocol):
    def account_by_email(self, email: str) -> Account | None: ...
    def account(self, account_id: UUID) -> Account | None: ...
    def role(self, name: str) -> Role | None: ...
    def refresh(self, session_id: UUID) -> RefreshTokenSession | None: ...
    def add(self, entity): ...
    def flush(self) -> None: ...
    def commit(self) -> None: ...


class SQLAlchemyAuthRepository:
    def __init__(self, session: Session) -> None:
        self.session = session

    def account_by_email(self, email: str) -> Account | None:
        return self.session.scalar(select(Account).where(Account.email == email.lower()))

    def account(self, account_id: UUID) -> Account | None:
        return self.session.get(Account, account_id)

    def role(self, name: str) -> Role | None:
        return self.session.scalar(select(Role).where(Role.name == name))

    def refresh(self, session_id: UUID) -> RefreshTokenSession | None:
        return self.session.get(RefreshTokenSession, session_id)

    def add(self, entity) -> None:
        self.session.add(entity)

    def flush(self) -> None:
        self.session.flush()

    def commit(self) -> None:
        self.session.commit()
