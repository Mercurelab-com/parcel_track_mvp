import logging
from typing import Optional
from sqlalchemy import create_engine, event, inspect, text
from sqlalchemy.orm import sessionmaker

from app.core.config import settings

logger = logging.getLogger(__name__)

# Normalize postgres:// URLs (e.g. Render/Railway) to postgresql:// for SQLAlchemy 2.0
database_url = settings.DATABASE_URL
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

# Determine connection arguments based on database dialect
connect_args = {}
if database_url.startswith("sqlite"):
    # SQLite requires check_same_thread=False for multi-threaded access in FastAPI
    connect_args["check_same_thread"] = False

# Create the SQLAlchemy database engine
engine = create_engine(
    database_url,
    connect_args=connect_args,
    pool_pre_ping=True,
    echo=False,
)

# Enable foreign key constraint enforcement on SQLite connections
if database_url.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

# Session factory for generating database sessions
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def ensure_schema_migrations(target_engine=engine) -> None:
    """Safely apply lightweight additive column migrations on SQLite/PostgreSQL.

    Ensures existing databases created prior to TripManifest or Financial Tracking
    support receive any missing additive columns and indexes on startup without
    destructive resets.
    """
    inspector = inspect(target_engine)
    if not inspector.has_table("parcels"):
        return

    existing_columns = {col["name"] for col in inspector.get_columns("parcels")}
    dialect_name = target_engine.dialect.name

    # Ordered list of (column_name, pg_ddl, sqlite_ddl, optional_index_ddl)
    parcel_migrations: list[tuple[str, str, str, Optional[str]]] = [
        (
            "manifest_id",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS manifest_id INTEGER REFERENCES trip_manifests(id) ON DELETE SET NULL",
            "ALTER TABLE parcels ADD COLUMN manifest_id INTEGER REFERENCES trip_manifests(id) ON DELETE SET NULL",
            "CREATE INDEX IF NOT EXISTS ix_parcels_manifest_id ON parcels (manifest_id)",
        ),
        (
            "shipping_fee",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS shipping_fee DOUBLE PRECISION NOT NULL DEFAULT 0.0",
            "ALTER TABLE parcels ADD COLUMN shipping_fee REAL NOT NULL DEFAULT 0.0",
            None,
        ),
        (
            "cod_amount",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS cod_amount DOUBLE PRECISION NOT NULL DEFAULT 0.0",
            "ALTER TABLE parcels ADD COLUMN cod_amount REAL NOT NULL DEFAULT 0.0",
            None,
        ),
        (
            "payment_timing",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS payment_timing VARCHAR(30) NOT NULL DEFAULT 'PAID_AT_ORIGIN'",
            "ALTER TABLE parcels ADD COLUMN payment_timing VARCHAR(30) NOT NULL DEFAULT 'PAID_AT_ORIGIN'",
            None,
        ),
        (
            "payment_method",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS payment_method VARCHAR(30) NOT NULL DEFAULT 'CASH'",
            "ALTER TABLE parcels ADD COLUMN payment_method VARCHAR(30) NOT NULL DEFAULT 'CASH'",
            "CREATE INDEX IF NOT EXISTS ix_parcels_payment_method ON parcels (payment_method)",
        ),
        (
            "is_paid",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS is_paid BOOLEAN NOT NULL DEFAULT TRUE",
            "ALTER TABLE parcels ADD COLUMN is_paid BOOLEAN NOT NULL DEFAULT 1",
            "CREATE INDEX IF NOT EXISTS ix_parcels_is_paid ON parcels (is_paid)",
        ),
        (
            "paid_branch",
            "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS paid_branch VARCHAR(150)",
            "ALTER TABLE parcels ADD COLUMN paid_branch VARCHAR(150)",
            "CREATE INDEX IF NOT EXISTS ix_parcels_paid_branch ON parcels (paid_branch)",
        ),
    ]

    pending = [m for m in parcel_migrations if m[0] not in existing_columns]
    if not pending:
        return

    with target_engine.begin() as conn:
        for col_name, pg_ddl, sqlite_ddl, idx_ddl in pending:
            logger.info(
                "Applying startup schema migration: adding parcels.%s (%s).",
                col_name,
                dialect_name,
            )
            conn.execute(text(pg_ddl if dialect_name == "postgresql" else sqlite_ddl))
            if idx_ddl:
                conn.execute(text(idx_ddl))


def get_db():
    """FastAPI dependency that yields an independent database session per request

    and guarantees cleanup by closing the session after the request finishes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
