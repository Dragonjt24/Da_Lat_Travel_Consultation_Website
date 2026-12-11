from logging.config import fileConfig
import os

from alembic import context
from sqlalchemy import engine_from_config, pool

from app.core.config import settings
from app.database.base import Base
import app.models  # noqa: F401

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def get_url() -> str:
    return os.getenv("DATABASE_URL") or settings.DATABASE_URL


def run_migrations_offline() -> None:
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = get_url()

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    allow_write = os.getenv("ALEMBIC_ALLOW_WRITE", "").strip() == "1"

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )

        with context.begin_transaction():
            if not allow_write and context.get_x_argument(as_dictionary=True).get("write") != "1":
                # Read-only inspection guard per docs/database-migration.md
                cmd_name = getattr(config.cmd_opts, "cmd", None)
                cmd_fn = getattr(cmd_name, "__name__", "")
                if cmd_fn in {"upgrade", "downgrade", "stamp"}:
                    raise RuntimeError(
                        "Online Alembic write blocked. Set ALEMBIC_ALLOW_WRITE=1 after verifying backup."
                    )
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
