class DomainError(Exception):
    pass


class ConflictError(DomainError):
    pass


class UnauthorizedError(DomainError):
    pass


class ForbiddenError(DomainError):
    pass


class NotFoundError(DomainError):
    pass


class LocationNotFoundError(NotFoundError):
    def __init__(self, location_id: object = "") -> None:
        super().__init__(f"Location not found: {location_id}")


class InvalidLocationFilterError(DomainError):
    pass


class OwnershipError(ForbiddenError):
    def __init__(self, resource: str = "resource") -> None:
        super().__init__(f"Bạn không có quyền thao tác trên {resource} này")
