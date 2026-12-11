"""JWT access-token primitives; rotation persistence belongs to AuthService."""
from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

from app.core.config import settings
from jose import JWTError, jwt


class TokenError(ValueError):
    pass


def _secret() -> str:
    secret = settings.JWT_SECRET_KEY
    if not secret or secret == "REPLACE_WITH_RANDOM_SECRET":
        raise TokenError("JWT_SECRET_KEY is not configured")
    return secret


def create_access_token(subject: UUID, roles: set[str]) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": str(subject), "roles": sorted(roles), "type": "access",
        "iat": now, "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, _secret(), algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(token, _secret(), algorithms=[settings.JWT_ALGORITHM])
    except JWTError as error:
        raise TokenError("Invalid access token") from error
    if payload.get("type") != "access" or not payload.get("sub"):
        raise TokenError("Invalid access token")
    return payload


def decode_bearer_token(token: str) -> UUID:
    payload = decode_access_token(token)
    try:
        return UUID(str(payload["sub"]))
    except ValueError as error:
        raise TokenError("Invalid access token") from error


def create_refresh_token(subject: UUID, session_id: UUID, token_version: int) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": str(subject), "sid": str(session_id), "ver": token_version,
        "type": "refresh", "iat": now, "exp": now + timedelta(days=30),
    }
    return jwt.encode(payload, _secret(), algorithm=settings.JWT_ALGORITHM)


def decode_refresh_token(token: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(token, _secret(), algorithms=[settings.JWT_ALGORITHM])
    except JWTError as error:
        raise TokenError("Invalid refresh token") from error
    if payload.get("type") != "refresh" or not payload.get("sub") or not payload.get("sid"):
        raise TokenError("Invalid refresh token")
    return payload
