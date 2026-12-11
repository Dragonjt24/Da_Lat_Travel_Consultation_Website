from uuid import uuid4

import pytest
from app.core import jwt as jwt_module
from app.core.security import hash_password, needs_rehash, verify_password


def test_argon2_hash_is_verifiable_and_never_plaintext():
    password = "correct horse battery staple"
    hashed = hash_password(password)
    assert hashed.startswith("$argon2")
    assert password not in hashed
    assert verify_password(password, hashed)
    assert not verify_password("wrong", hashed)
    assert needs_rehash(hashed) is False


def test_jwt_requires_environment_secret(monkeypatch):
    monkeypatch.setattr(jwt_module.settings, "JWT_SECRET_KEY", "")
    with pytest.raises(jwt_module.TokenError, match="not configured"):
        jwt_module.create_access_token(uuid4(), {"TOURIST"})
