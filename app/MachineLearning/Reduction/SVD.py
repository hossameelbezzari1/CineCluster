from typing import Dict, Any
import numpy as np
from sklearn.decomposition import TruncatedSVD


class SVDReducer:
    """Dimensionality reduction via TruncatedSVD for sparse/multi-label movie features."""

    def __init__(self, n_components: int = 10, random_state: int = 42):
        self.n_components = n_components
        self.random_state = random_state
        self.model: TruncatedSVD | None = None

    def fit_transform(self, X: np.ndarray) -> Dict[str, Any]:
        max_comp = max(2, min(self.n_components, X.shape[1] - 1, X.shape[0] - 1))
        self.model = TruncatedSVD(n_components=max_comp, random_state=self.random_state)
        reduced = self.model.fit_transform(X)
        explained = self.model.explained_variance_ratio_.tolist()
        cumulative = np.cumsum(explained).tolist()
        return {
            "matrix": reduced,
            "coords_2d": reduced[:, :2],
            "n_components": max_comp,
            "explained_variance_ratio": [round(float(v), 4) for v in explained],
            "cumulative_variance": [round(float(v), 4) for v in cumulative],
            "total_explained_variance": round(float(cumulative[-1]) if cumulative else 0.0, 4),
        }
