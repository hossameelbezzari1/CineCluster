from typing import Dict, Any, Tuple, List
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from config.app import app_config
from config.machine_learning import ML_CONFIG
from app.Models.Movie import Movie
from app.MachineLearning.Preprocessing.Encoder import GenreEncoder
from app.MachineLearning.Preprocessing.Scaler import FeatureScaler


class PreprocessingService:
    """Builds and inspects the encoded + scaled feature matrix from SQLite movies."""

    @staticmethod
    def load_movies_dataframe(db: Session) -> pd.DataFrame:
        movies = db.query(Movie).order_by(Movie.movie_id.asc()).all()
        if not movies:
            return pd.DataFrame()
        rows = [
            {
                "movieId": m.movie_id,
                "title": m.title,
                "clean_title": m.clean_title,
                "genres": m.genres_raw,
                "avg_rating": float(m.avg_rating),
                "rating_count": int(m.rating_count),
                "rating_std": float(m.rating_std),
                "log_popularity": float(np.log1p(m.rating_count)),
                "release_year": int(m.release_year or 2000),
                "duration_min": int(m.duration_min or 110),
                "tag_count": int(m.tag_count or 0),
            }
            for m in movies
        ]
        return pd.DataFrame(rows)

    @classmethod
    def build_feature_matrix(
        cls,
        db: Session,
        genre_weight: float | None = None,
        numeric_weight: float | None = None,
    ) -> Tuple[pd.DataFrame, np.ndarray, List[str], List[str]]:
        df = cls.load_movies_dataframe(db)
        if df.empty:
            return df, np.empty((0, 0)), [], []

        encoder = GenreEncoder()
        genre_df, genre_classes = encoder.fit_transform(df["genres"])

        scaler = FeatureScaler(
            genre_weight=genre_weight if genre_weight is not None else ML_CONFIG["genre_weight"],
            numeric_weight=numeric_weight if numeric_weight is not None else ML_CONFIG["numeric_weight"],
        )
        X, feature_names = scaler.fit_transform(df, genre_df)
        return df, X, feature_names, genre_classes

    @classmethod
    def run_and_summarize(
        cls,
        db: Session,
        genre_weight: float = 1.5,
        numeric_weight: float = 1.0,
    ) -> Dict[str, Any]:
        df, X, feature_names, genre_classes = cls.build_feature_matrix(
            db, genre_weight=genre_weight, numeric_weight=numeric_weight
        )
        if df.empty:
            return {"status": "empty", "movies_count": 0}

        # Persist processed parquet/csv snapshot for transparency
        processed_path = app_config.PROCESSED_DIR / "features_snapshot.csv"
        processed_path.parent.mkdir(parents=True, exist_ok=True)
        out_df = pd.DataFrame(X, columns=feature_names)
        out_df.insert(0, "movieId", df["movieId"].values)
        out_df.insert(1, "title", df["title"].values)
        out_df.to_csv(processed_path, index=False)

        # Genre distribution counts
        genre_counts = []
        for g in genre_classes:
            col = f"genre_{g}"
            cnt = int((out_df[col] > 0).sum())
            genre_counts.append({"genre": g, "count": cnt, "percentage": round(cnt / len(df) * 100, 1)})
        genre_counts.sort(key=lambda x: x["count"], reverse=True)

        numeric_summary = {}
        for col in ["avg_rating", "rating_count", "release_year", "duration_min"]:
            numeric_summary[col] = {
                "mean": round(float(df[col].mean()), 2),
                "std": round(float(df[col].std()), 2),
                "min": round(float(df[col].min()), 2),
                "max": round(float(df[col].max()), 2),
            }

        sample_encoded = []
        for idx in range(min(8, len(df))):
            row = df.iloc[idx]
            active_genres = [g for g in str(row["genres"]).split("|") if g and g != "(no genres listed)"]
            sample_encoded.append({
                "movie_id": int(row["movieId"]),
                "title": str(row["title"]),
                "active_genres": active_genres,
                "genre_vector_sum": len(active_genres),
                "avg_rating": round(float(row["avg_rating"]), 2),
                "rating_count": int(row["rating_count"]),
                "duration_min": int(row["duration_min"]),
                "release_year": int(row["release_year"]),
            })

        return {
            "status": "ready",
            "movies_count": int(len(df)),
            "n_features": int(X.shape[1]),
            "n_genres": len(genre_classes),
            "genre_weight": genre_weight,
            "numeric_weight": numeric_weight,
            "feature_names": feature_names,
            "genre_distribution": genre_counts,
            "numeric_summary": numeric_summary,
            "sample_rows": sample_encoded,
            "snapshot_path": str(processed_path),
        }
