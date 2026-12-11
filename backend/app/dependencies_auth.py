from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from app.core.jwt import TokenError, decode_token
from app.dependencies import get_auth_service
from app.models import Account
from app.services.auth import AuthService

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=True)
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)


def get_current_account_id(token: Annotated[str, Depends(oauth2_scheme)]) -> UUID:
    try:
        payload = decode_token(token, "access")
        return UUID(str(payload["sub"]))
    except (TokenError, ValueError, KeyError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token xác thực không hợp lệ hoặc đã hết hạn",
            headers={"WWW-Authenticate": "Bearer"},
        ) from None


def get_current_account(
    account_id: Annotated[UUID, Depends(get_current_account_id)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
    token: Annotated[str, Depends(oauth2_scheme)],
) -> Account:
    payload = decode_token(token, "access")
    account = auth_service.current_user(account_id)
    if int(payload.get("ver", -1)) != account.token_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Phiên đăng nhập đã bị vô hiệu hóa",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return account


def get_optional_account(
    token: Annotated[str | None, Depends(optional_oauth2_scheme)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> Account | None:
    if not token:
        return None
    try:
        payload = decode_token(token, "access")
        account = auth_service.current_user(UUID(str(payload["sub"])))
        if int(payload.get("ver", -1)) != account.token_version:
            return None
        return account
    except Exception:
        return None


def require_roles(*required_roles: str):
    def dependency(
        account: Annotated[Account, Depends(get_current_account)],
    ) -> Account:
        user_roles = {r.name for r in account.roles}
        if not any(role in user_roles for role in required_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Bạn không có quyền truy cập chức năng này",
            )
        return account

    return dependency


CurrentAccountId = Annotated[UUID, Depends(get_current_account_id)]
CurrentAccount = Annotated[Account, Depends(get_current_account)]
OptionalAccount = Annotated[Account | None, Depends(get_optional_account)]
TouristAccount = Annotated[Account, Depends(require_roles("TOURIST", "ADMIN"))]
SupplierAccount = Annotated[Account, Depends(require_roles("SUPPLIER", "ADMIN"))]
AdminAccount = Annotated[Account, Depends(require_roles("ADMIN"))]
