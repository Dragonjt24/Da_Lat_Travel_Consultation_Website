import contextvars
import logging
import time
import uuid

request_id_context: contextvars.ContextVar[str] = contextvars.ContextVar(
    "request_id", default="-"
)


def configure_logging() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
    )


def new_request_id(header_value: str | None = None) -> str:
    if header_value and len(header_value) <= 64:
        return header_value
    return str(uuid.uuid4())


def elapsed_ms(started: float) -> float:
    return round((time.perf_counter() - started) * 1000, 2)
