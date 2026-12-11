"""Compatibility import for the canonical AIProposal mapping."""

from app.models.entities import AIProposal

AIRecommendation = AIProposal

__all__ = ["AIProposal", "AIRecommendation"]
