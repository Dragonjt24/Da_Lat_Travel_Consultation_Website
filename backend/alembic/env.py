"""PostgreSQL migrations: explicit URL and read-only unless opted into writes."""
import os

from alembic import context
from sqlalchemy import create_engine, inspect, pool, text

from app.models import Account
from app.database.migration_validation import validate_existing_schema

config = context.config
target_metadata = Account.metadata
url = os.environ.get('DATABASE_URL')
if not url:
    raise RuntimeError('Set DATABASE_URL explicitly; migrations have no default database.')

options = dict(target_metadata=target_metadata, compare_type=True, compare_server_default=True)

if context.is_offline_mode():
    context.configure(url=url, literal_binds=True, dialect_opts={'paramstyle': 'named'}, **options)
    with context.begin_transaction():
        context.run_migrations()
else:
    engine = create_engine(url, poolclass=pool.NullPool)
    try:
        with engine.connect() as connection:
            if connection.dialect.name != 'postgresql':
                raise RuntimeError('DaLatTravel migrations require PostgreSQL.')
            with connection.begin():
                if os.environ.get('ALEMBIC_ALLOW_WRITE') != '1':
                    connection.execute(text('SET TRANSACTION READ ONLY'))
                connection.execute(text("SET LOCAL lock_timeout = '5s'"))
                connection.execute(text("SET LOCAL statement_timeout = '60s'"))
                tables = set(inspect(connection).get_table_names())
                versioned = 'alembic_version' in tables and connection.scalar(text('SELECT count(*) FROM alembic_version')) > 0
                if os.environ.get('ALEMBIC_ALLOW_WRITE') == '1' and tables - {'alembic_version'} and not versioned:
                    # Existing installations may only be adopted after full schema verification.
                    validate_existing_schema(connection, target_metadata)
                context.configure(connection=connection, **options)
                with context.begin_transaction():
                    context.run_migrations()
    finally:
        engine.dispose()
