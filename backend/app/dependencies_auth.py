from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer

from app.core.jwt import TokenError, decode_bearer_token
from app.dependencies import get_auth_service
from app.services.auth import AuthService

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")
AuthDependency = Annotated[AuthService, Depends(get_auth_service)]


def get_current_account_id(token: Annotated[str, Depends(oauth2_scheme)]) -> UUID:
    try:
        return decode_bearer_token(token)
    except TokenError as error:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid access token") from error


CurrentAccountId = Annotated[UUID, Depends(get_current_account_id)]


def require_roles(*required: str):
    def dependency(account_id: CurrentAccountId, service: AuthDependency) -> UUID:
        account = service.current_user(account_id)
        roles = {role.name for role in account.roles}
        if not roles.intersection(required):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")
        return account_id
    return dependency


AdminAccount = Annotated[UUID, Depends(require_roles("ADMIN"))]
ProviderAccount = Annotated[UUID, Depends(require_roles("PROVIDER", "ADMIN"))]
TouristAccount = Annotated[UUID, Depends(require_roles("TOURIST", "ADMIN"))]
