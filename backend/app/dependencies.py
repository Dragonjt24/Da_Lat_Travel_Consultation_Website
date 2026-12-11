from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.repositories.auth import AuthRepository
from app.services.auth import AuthService

DatabaseSession = Annotated[Session, Depends(get_db)]


def get_auth_repository(db: DatabaseSession) -> AuthRepository:
    return AuthRepository(db)


def get_auth_service(
    repository: Annotated[AuthRepository, Depends(get_auth_repository)],
) -> AuthService:
    return AuthService(repository)
