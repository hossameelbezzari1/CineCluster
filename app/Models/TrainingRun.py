import json
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Float, Text, DateTime
from sqlalchemy.orm import relationship
from config.database import Base


class TrainingRun(Base):
    __tablename__ = "training_runs"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    algorithm = Column(String(50), nullable=False, index=True)
    n_clusters = Column(Integer, nullable=False, default=0)
    params_json = Column(Text, nullable=False, default="{}")
    reduction_method = Column(String(50), nullable=False, default="svd+tsne")
    silhouette_score = Column(Float, nullable=True)
    davies_bouldin_score = Column(Float, nullable=True)
    calinski_harabasz_score = Column(Float, nullable=True)
    n_movies = Column(Integer, nullable=False, default=0)
    noise_count = Column(Integer, nullable=False, default=0)
    status = Column(String(40), nullable=False, default="completed")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    assignments = relationship("MovieCluster", back_populates="training_run", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        try:
            params = json.loads(self.params_json or "{}")
        except Exception:
            params = {}
        return {
            "id": self.id,
            "name": self.name,
            "algorithm": self.algorithm,
            "n_clusters": self.n_clusters,
            "params": params,
            "reduction_method": self.reduction_method,
            "silhouette_score": round(float(self.silhouette_score), 4) if self.silhouette_score is not None else None,
            "davies_bouldin_score": round(float(self.davies_bouldin_score), 4) if self.davies_bouldin_score is not None else None,
            "calinski_harabasz_score": round(float(self.calinski_harabasz_score), 2) if self.calinski_harabasz_score is not None else None,
            "n_movies": self.n_movies,
            "noise_count": self.noise_count,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
