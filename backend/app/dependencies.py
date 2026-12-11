"""FastAPI dependency providers for the application composition root."""

from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.repositories.auth import AuthRepository, SQLAlchemyAuthRepository
from app.repositories.location import LocationRepository
from app.repositories.sqlalchemy_location import SQLAlchemyLocationRepository
from app.services.auth import AuthService
from app.services.location import LocationService

DatabaseSession = Annotated[Session, Depends(get_db)]


def get_location_repository(db: DatabaseSession) -> LocationRepository:
    return SQLAlchemyLocationRepository(db)


LocationRepositoryDependency = Annotated[
    LocationRepository, Depends(get_location_repository)
]


def get_location_service(
    repository: LocationRepositoryDependency,
) -> LocationService:
    return LocationService(repository)


LocationServiceDependency = Annotated[LocationService, Depends(get_location_service)]


def get_auth_repository(db: DatabaseSession) -> AuthRepository:
    return SQLAlchemyAuthRepository(db)


def get_auth_service(
    repository: Annotated[AuthRepository, Depends(get_auth_repository)],
) -> AuthService:
    return AuthService(repository)
