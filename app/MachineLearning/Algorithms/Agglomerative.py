from typing import Dict, Any
import numpy as np
from sklearn.cluster import AgglomerativeClustering


class AgglomerativeClusterer:
    """Hierarchical Agglomerative Clustering wrapper."""

    def __init__(self, n_clusters: int = 6, linkage: str = "ward"):
        self.n_clusters = n_clusters
        self.linkage = linkage if linkage in {"ward", "complete", "average", "single"} else "ward"
        self.model: AgglomerativeClustering | None = None

    def fit_predict(self, X: np.ndarray) -> Dict[str, Any]:
        k = max(2, min(self.n_clusters, X.shape[0] - 1))
        self.model = AgglomerativeClustering(n_clusters=k, linkage=self.linkage)
        labels = self.model.fit_predict(X)
        return {
            "labels": labels,
            "n_clusters": int(len(set(labels))),
            "linkage": self.linkage,
        }
