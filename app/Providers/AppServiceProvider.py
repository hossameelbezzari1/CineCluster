"""Application service provider: initializes database schema, default dataset, and baseline runs."""
from config.database import Base, engine, SessionLocal
import app.Models  # noqa: F401
from app.Services.DatasetService import DatasetService
from app.Services.ClusteringService import ClusteringService


def boot_application() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        DatasetService.ensure_initial_dataset(db)
        ClusteringService.ensure_default_runs(db)
    finally:
        db.close()
