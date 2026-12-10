import logging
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

    Ensures existing databases created prior to TripManifest support receive
    the nullable `parcels.manifest_id` foreign key column and index without
    requiring manual DDL or destructive resets.
    """
    inspector = inspect(target_engine)
    if not inspector.has_table("parcels"):
        return

    existing_columns = {col["name"] for col in inspector.get_columns("parcels")}
    if "manifest_id" in existing_columns:
        return

    dialect_name = target_engine.dialect.name
    logger.info(
        "Applying startup schema migration: adding parcels.manifest_id (%s).",
        dialect_name,
    )
    with target_engine.begin() as conn:
        if dialect_name == "postgresql":
            conn.execute(
                text(
                    "ALTER TABLE parcels ADD COLUMN IF NOT EXISTS "
                    "manifest_id INTEGER REFERENCES trip_manifests(id) ON DELETE SET NULL"
                )
            )
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_parcels_manifest_id "
                    "ON parcels (manifest_id)"
                )
            )
        else:
            conn.execute(
                text(
                    "ALTER TABLE parcels ADD COLUMN manifest_id INTEGER "
                    "REFERENCES trip_manifests(id) ON DELETE SET NULL"
                )
            )
            conn.execute(
                text(
                    "CREATE INDEX IF NOT EXISTS ix_parcels_manifest_id "
                    "ON parcels (manifest_id)"
                )
            )


def get_db():
    """FastAPI dependency that yields an independent database session per request

    and guarantees cleanup by closing the session after the request finishes.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
