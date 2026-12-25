from typing import List, Tuple
import pandas as pd
from sklearn.preprocessing import MultiLabelBinarizer


class GenreEncoder:
    """Multi-label encodes pipe-separated movie genres (e.g. 'Action|Sci-Fi|Thriller')."""

    def __init__(self):
        self.mlb = MultiLabelBinarizer()
        self.classes_: List[str] = []

    @staticmethod
    def parse_genres(genres_raw: str) -> List[str]:
        if not isinstance(genres_raw, str) or not genres_raw.strip():
            return []
        return [
            g.strip()
            for g in genres_raw.split("|")
            if g.strip() and g.strip() != "(no genres listed)"
        ]

    def fit_transform(self, genres_series: pd.Series) -> Tuple[pd.DataFrame, List[str]]:
        genre_lists = [self.parse_genres(val) for val in genres_series]
        encoded = self.mlb.fit_transform(genre_lists)
        self.classes_ = [str(c) for c in self.mlb.classes_]
        encoded_df = pd.DataFrame(
            encoded,
            columns=[f"genre_{c}" for c in self.classes_],
            index=genres_series.index,
        )
        return encoded_df, self.classes_

    def transform(self, genres_series: pd.Series) -> pd.DataFrame:
        genre_lists = [self.parse_genres(val) for val in genres_series]
        encoded = self.mlb.transform(genre_lists)
        return pd.DataFrame(
            encoded,
            columns=[f"genre_{c}" for c in self.classes_],
            index=genres_series.index,
        )
