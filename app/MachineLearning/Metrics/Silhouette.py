from collections import Counter
from typing import Dict, Any, List
import numpy as np
import pandas as pd
from sklearn.metrics import silhouette_score, silhouette_samples, davies_bouldin_score, calinski_harabasz_score


class SilhouetteEvaluator:
    """Computes quantitative clustering metrics and qualitative cluster coherence profiles."""

    @staticmethod
    def evaluate(X: np.ndarray, labels: np.ndarray) -> Dict[str, Any]:
        labels = np.asarray(labels)
        mask = labels != -1
        unique_valid = set(labels[mask])

        sample_scores = np.zeros(len(labels), dtype=float)
        if len(unique_valid) < 2 or np.sum(mask) <= len(unique_valid):
            return {
                "silhouette_score": None,
                "davies_bouldin_score": None,
                "calinski_harabasz_score": None,
                "sample_scores": sample_scores.tolist(),
                "per_cluster_silhouette": {},
            }

        X_valid = X[mask]
        y_valid = labels[mask]

        overall_sil = float(silhouette_score(X_valid, y_valid))
        db_score = float(davies_bouldin_score(X_valid, y_valid))
        ch_score = float(calinski_harabasz_score(X_valid, y_valid))

        valid_samples = silhouette_samples(X_valid, y_valid)
        sample_scores[mask] = valid_samples

        per_cluster = {}
        for cid in sorted(unique_valid):
            c_scores = valid_samples[y_valid == cid]
            per_cluster[int(cid)] = round(float(np.mean(c_scores)), 4)

        return {
            "silhouette_score": round(overall_sil, 4),
            "davies_bouldin_score": round(db_score, 4),
            "calinski_harabasz_score": round(ch_score, 2),
            "sample_scores": [round(float(s), 4) for s in sample_scores],
            "per_cluster_silhouette": per_cluster,
        }

    @staticmethod
    def qualitative_profiles(df: pd.DataFrame, labels: np.ndarray, top_examples: int = 5) -> List[Dict[str, Any]]:
        """Generates human-readable cluster families with dominant genres and iconic movie examples."""
        work = df.copy()
        work["cluster"] = labels
        profiles = []

        for cid in sorted(work["cluster"].unique()):
            sub = work[work["cluster"] == cid]
            genre_counter: Counter = Counter()
            for g_str in sub["genres"]:
                for g in str(g_str).split("|"):
                    if g and g != "(no genres listed)":
                        genre_counter[g] += 1

            top_genres = [
                {"genre": g, "count": int(cnt), "share": round(cnt / len(sub) * 100, 1)}
                for g, cnt in genre_counter.most_common(4)
            ]

            dominant_label = (
                "Noise / Outliers"
                if int(cid) == -1
                else " / ".join([g["genre"] for g in top_genres[:2]]) or f"Cluster {cid}"
            )

            examples_df = sub.sort_values(by=["rating_count", "avg_rating"], ascending=[False, False]).head(top_examples)
            examples = [
                {
                    "movie_id": int(row["movieId"]),
                    "title": str(row["title"]),
                    "genres": str(row["genres"]).split("|"),
                    "avg_rating": round(float(row["avg_rating"]), 2),
                    "rating_count": int(row["rating_count"]),
                    "release_year": int(row["release_year"]),
                    "duration_min": int(row["duration_min"]),
                }
                for _, row in examples_df.iterrows()
            ]

            profiles.append({
                "cluster_id": int(cid),
                "name": dominant_label,
                "size": int(len(sub)),
                "avg_rating": round(float(sub["avg_rating"].mean()), 2),
                "avg_popularity": round(float(sub["rating_count"].mean()), 1),
                "avg_year": int(round(float(sub["release_year"].mean()))),
                "avg_duration": int(round(float(sub["duration_min"].mean()))),
                "top_genres": top_genres,
                "examples": examples,
            })

        return profiles
