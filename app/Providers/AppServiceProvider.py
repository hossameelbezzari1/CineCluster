"""Application service provider: initializes database schema, default dataset, baseline runs, published model, and default users."""
from config.database import Base, engine, SessionLocal
import app.Models  # noqa: F401
from app.Services.DatasetService import DatasetService
from app.Services.ClusteringService import ClusteringService
from app.Services.AuthService import AuthService
from app.Services.ModelPublishingService import ModelPublishingService


def boot_application() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        DatasetService.ensure_initial_dataset(db)
        ClusteringService.ensure_default_runs(db)
        ModelPublishingService.ensure_initial_published(db)
        AuthService.ensure_default_users(db)
    finally:
        db.close()
