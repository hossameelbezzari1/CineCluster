from typing import Dict, Any, List
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score


class KMeansClusterer:
    """K-Means clustering wrapper with elbow/silhouette diagnostics."""

    def __init__(self, n_clusters: int = 6, random_state: int = 42, n_init: int = 10):
        self.n_clusters = n_clusters
        self.random_state = random_state
        self.n_init = n_init
        self.model: KMeans | None = None

    def fit_predict(self, X: np.ndarray) -> Dict[str, Any]:
        k = max(2, min(self.n_clusters, X.shape[0] - 1))
        self.model = KMeans(n_clusters=k, random_state=self.random_state, n_init=self.n_init)
        labels = self.model.fit_predict(X)
        return {
            "labels": labels,
            "n_clusters": int(len(set(labels))),
            "inertia": round(float(self.model.inertia_), 2),
            "centers": self.model.cluster_centers_,
        }

    @staticmethod
    def elbow_analysis(X: np.ndarray, k_min: int = 2, k_max: int = 10, random_state: int = 42) -> List[Dict[str, Any]]:
        results = []
        upper = min(k_max, X.shape[0] - 1)
        for k in range(max(2, k_min), upper + 1):
            km = KMeans(n_clusters=k, random_state=random_state, n_init=10)
            labels = km.fit_predict(X)
            sil = float(silhouette_score(X, labels)) if len(set(labels)) > 1 else 0.0
            results.append({
                "k": k,
                "inertia": round(float(km.inertia_), 2),
                "silhouette": round(sil, 4),
            })
        return results
