class ServiceError(Exception):
    """Base class for domain errors, independent of HTTP."""


class LocationNotFoundError(ServiceError):
    def __init__(self, location_id):
        super().__init__(f"Location {location_id} was not found")
        self.location_id = location_id


class InvalidLocationFilterError(ServiceError):
    pass


class ConflictError(ServiceError):
    pass


class UnauthorizedError(ServiceError):
    pass


class ForbiddenError(ServiceError):
    pass


class OwnershipError(ForbiddenError):
    def __init__(self, resource: str = "resource"):
        super().__init__(f"Actor does not own this {resource}")
