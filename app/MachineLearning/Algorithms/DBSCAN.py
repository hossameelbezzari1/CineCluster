from typing import Dict, Any
import numpy as np
from sklearn.cluster import DBSCAN


class DBSCANClusterer:
    """Density-Based Spatial Clustering of Applications with Noise (DBSCAN)."""

    def __init__(self, eps: float = 1.6, min_samples: int = 5):
        self.eps = eps
        self.min_samples = min_samples
        self.model: DBSCAN | None = None

    def fit_predict(self, X: np.ndarray) -> Dict[str, Any]:
        self.model = DBSCAN(eps=self.eps, min_samples=max(2, self.min_samples))
        labels = self.model.fit_predict(X)
        unique_clusters = [c for c in set(labels) if c != -1]
        noise_count = int(np.sum(labels == -1))
        return {
            "labels": labels,
            "n_clusters": len(unique_clusters),
            "noise_count": noise_count,
            "eps": self.eps,
            "min_samples": self.min_samples,
        }
