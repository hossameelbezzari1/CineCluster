from typing import Dict, Any
import numpy as np
from sklearn.manifold import TSNE


class TSNEReducer:
    """Non-linear 2D manifold projection via t-SNE for interactive cluster visualization."""

    def __init__(self, perplexity: float = 30.0, max_iter: int = 500, random_state: int = 42):
        self.perplexity = perplexity
        self.max_iter = max_iter
        self.random_state = random_state

    def fit_transform(self, X: np.ndarray) -> Dict[str, Any]:
        n_samples = X.shape[0]
        if n_samples < 4:
            coords = np.zeros((n_samples, 2), dtype=float)
            return {"coords_2d": coords, "perplexity_used": 1.0}

        safe_perplexity = float(min(self.perplexity, max(2.0, (n_samples - 1) / 3.0)))
        tsne = TSNE(
            n_components=2,
            perplexity=safe_perplexity,
            max_iter=self.max_iter,
            init="pca" if n_samples >= 5 else "random",
            learning_rate="auto",
            random_state=self.random_state,
        )
        coords = tsne.fit_transform(X)
        return {
            "coords_2d": coords,
            "perplexity_used": round(safe_perplexity, 2),
            "kl_divergence": round(float(getattr(tsne, "kl_divergence_", 0.0)), 4),
        }
