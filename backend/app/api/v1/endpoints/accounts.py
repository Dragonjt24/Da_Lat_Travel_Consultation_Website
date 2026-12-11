from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.dependencies import get_auth_service
from app.dependencies_auth import CurrentAccountId
from app.schemas.auth import (
    AccountResponse,
    AdminBootstrapRequest,
    BootstrapStatusResponse,
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RefreshRequest,
    RegisterRequest,
    StarterBootstrapRequest,
    SupplierRegisterRequest,
    TokenResponse,
)
from app.services.auth import AuthService

router = APIRouter()
Auth = Annotated[AuthService, Depends(get_auth_service)]


@router.get("/bootstrap-status", response_model=BootstrapStatusResponse)
def bootstrap_status(service: Auth) -> BootstrapStatusResponse:
    return service.bootstrap_status()


@router.post("/bootstrap-starter", response_model=list[AccountResponse], status_code=status.HTTP_201_CREATED)
def bootstrap_starter(payload: StarterBootstrapRequest, service: Auth) -> list[AccountResponse]:
    accounts = service.bootstrap_starter_accounts(payload)
    return [service.to_account_response(acc) for acc in accounts]


@router.post("/register", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, service: Auth) -> AccountResponse:
    account = service.register_tourist(payload.email, payload.password, payload.full_name, payload.phone)
    return service.to_account_response(account)


@router.post("/register-supplier", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def register_supplier(payload: SupplierRegisterRequest, service: Auth) -> AccountResponse:
    account = service.register_supplier(payload)
    return service.to_account_response(account)


@router.post("/admin-bootstrap", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
def admin_bootstrap(payload: AdminBootstrapRequest, service: Auth) -> AccountResponse:
    account = service.bootstrap_admin(payload)
    return service.to_account_response(account)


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
    return service.to_account_response(service.current_user(account_id))


@router.patch("/profile", response_model=AccountResponse)
def update_profile(
    payload: ProfileUpdateRequest,
    account_id: CurrentAccountId,
    service: Auth,
) -> AccountResponse:
    return service.to_account_response(service.update_profile(account_id, payload))


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
def change_password(
    payload: ChangePasswordRequest,
    account_id: CurrentAccountId,
    service: Auth,
) -> None:
    service.change_password(account_id, payload.current_password, payload.new_password)
