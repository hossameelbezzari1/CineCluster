from typing import List, Tuple
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler


class FeatureScaler:
    """Standardizes numeric movie features and combines them with encoded genres."""

    NUMERIC_COLUMNS = ["avg_rating", "log_popularity", "release_year", "duration_min", "rating_std"]

    def __init__(self, genre_weight: float = 1.5, numeric_weight: float = 1.0):
        self.scaler = StandardScaler()
        self.genre_weight = genre_weight
        self.numeric_weight = numeric_weight
        self.feature_names_: List[str] = []

    def fit_transform(
        self,
        df: pd.DataFrame,
        genre_df: pd.DataFrame,
        numeric_cols: List[str] | None = None,
    ) -> Tuple[np.ndarray, List[str]]:
        cols = numeric_cols or [c for c in self.NUMERIC_COLUMNS if c in df.columns]
        num_matrix = df[cols].fillna(0.0).to_numpy(dtype=float)
        scaled_num = self.scaler.fit_transform(num_matrix) * self.numeric_weight

        genre_matrix = genre_df.to_numpy(dtype=float) * self.genre_weight
        combined = np.hstack([genre_matrix, scaled_num])
        self.feature_names_ = list(genre_df.columns) + cols
        return combined, self.feature_names_
