from collections.abc import Generator

from app.database import get_db as database_session
from sqlalchemy.orm import Session


def get_db() -> Generator[Session, None, None]:
    """Backward-compatible alias with request-scoped cleanup."""
    yield from database_session()
