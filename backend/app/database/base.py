"""Shared declarative registry, independent of engine configuration."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass
