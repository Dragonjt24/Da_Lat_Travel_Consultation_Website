from typing import Annotated

from app.dependencies import get_auth_service
from app.dependencies_auth import CurrentAccountId
from app.schemas.account import AccountResponse
from app.schemas.auth import (
    ChangePasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
)
from app.services.auth import AuthService
from fastapi import APIRouter, Depends, status

router = APIRouter()
Auth = Annotated[AuthService, Depends(get_auth_service)]


@router.post("/register", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, service: Auth) -> AccountResponse:
    return AccountResponse.model_validate(service.register_tourist(payload.email, payload.password, payload.full_name))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, service: Auth) -> TokenResponse:
    access, refresh = service.login(payload.email, payload.password)
    return TokenResponse(access_token=access, refresh_token=refresh)


@router.post("/refresh", response_model=TokenResponse)
def refresh(payload: RefreshRequest, service: Auth) -> TokenResponse:
    access, refresh_token = service.refresh(payload.refresh_token)
    return TokenResponse(access_token=access, refresh_token=refresh_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(payload: RefreshRequest, service: Auth) -> None:
    service.logout(payload.refresh_token)


@router.get("/me", response_model=AccountResponse)
def current_user(account_id: CurrentAccountId, service: Auth) -> AccountResponse:
    return AccountResponse.model_validate(service.current_user(account_id))


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(payload: ChangePasswordRequest, account_id: CurrentAccountId, service: Auth) -> None:
    service.change_password(account_id, payload.current_password, payload.new_password)
