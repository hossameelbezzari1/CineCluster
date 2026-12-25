"""Background job helpers for asynchronous training or dataset import."""
from config.database import SessionLocal
from app.Services.ClusteringService import ClusteringService


def run_training_job(algorithm: str = "kmeans", n_clusters: int = 6, name: str | None = None):
    db = SessionLocal()
    try:
        return ClusteringService.train(db, algorithm=algorithm, n_clusters=n_clusters, name=name)
    finally:
        db.close()
