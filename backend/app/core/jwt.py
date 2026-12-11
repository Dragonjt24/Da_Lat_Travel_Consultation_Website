from datetime import UTC, datetime, timedelta
from typing import Any
from uuid import UUID

import jwt
from jwt import InvalidTokenError

from app.core.config import settings


class TokenError(Exception):
    pass


def create_access_token(account_id: UUID, roles: set[str] | list[str], token_version: int = 1) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": str(account_id),
        "roles": sorted(set(roles)),
        "type": "access",
        "ver": token_version,
        "iat": now,
        "exp": now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(account_id: UUID, session_id: UUID, token_version: int) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": str(account_id),
        "sid": str(session_id),
        "type": "refresh",
        "ver": token_version,
        "iat": now,
        "exp": now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_token(token: str, expected_type: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except InvalidTokenError as exc:
        raise TokenError("Token không hợp lệ hoặc đã hết hạn") from exc
    if payload.get("type") != expected_type:
        raise TokenError("Loại token không hợp lệ")
    return payload
