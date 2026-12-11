"""Compatibility import for the canonical Supplier mapping."""

from app.models.entities import Supplier

Provider = Supplier

__all__ = ["Provider", "Supplier"]
