from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import (
    health,
    manifests,
    parcels,
    pilot_requests,
    reconciliation,
    settings as settings_routes,
    support,
)
from app.core.config import settings
from app.db.base import Base
from app.db.database import engine, ensure_schema_migrations
import app.models  # Ensures all models are registered with Base.metadata before create_all


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create database tables automatically if they do not exist
    Base.metadata.create_all(bind=engine)
    # Safely add additive columns (e.g., parcels.manifest_id) on existing DBs
    ensure_schema_migrations(engine)
    yield
    # Shutdown logic


# Initialize FastAPI application with lifespan event handler
app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "ParcelTrack Backend API — Parcel registration and tracking system "
        "for transport agencies in Cameroon."
    ),
    version="0.1.0",
    lifespan=lifespan,
)

# Configure CORS for local Vite dev and configured production frontends (e.g. Vercel)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Register route controllers
app.include_router(health.router)
app.include_router(parcels.router, prefix=settings.API_PREFIX)
app.include_router(pilot_requests.router, prefix="/api/v1/public")
app.include_router(settings_routes.router, prefix="/api/v1")
app.include_router(support.router, prefix="/api/v1")
app.include_router(manifests.router, prefix="/api/v1")
app.include_router(reconciliation.router, prefix="/api/v1")
