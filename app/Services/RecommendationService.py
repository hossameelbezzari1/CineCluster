from typing import Dict, Any, Optional
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session

from app.Models.TrainingRun import TrainingRun
from app.Models.MovieCluster import MovieCluster
from app.Services.PreprocessingService import PreprocessingService


class RecommendationService:
    """Bonus Challenge: Suggests nearest-neighbor movies from a given title or movie_id."""

    @staticmethod
    def suggest_neighbors(
        db: Session,
        query: Optional[str] = None,
        movie_id: Optional[int] = None,
        top_k: int = 8,
    ) -> Dict[str, Any]:
        df, X, _, _ = PreprocessingService.build_feature_matrix(db)
        if df.empty:
            return {"target": None, "neighbors": [], "message": "No movies available."}

        target_idx = None
        if movie_id is not None:
            matches = df.index[df["movieId"] == movie_id].tolist()
            if matches:
                target_idx = matches[0]
        elif query:
            q_low = query.strip().lower()
            exact = df.index[df["title"].str.lower() == q_low].tolist()
            if exact:
                target_idx = exact[0]
            else:
                partial = df.index[df["title"].str.lower().str.contains(q_low, regex=False)].tolist()
                if partial:
                    target_idx = partial[0]

        if target_idx is None:
            return {
                "target": None,
                "neighbors": [],
                "message": f"No movie matched '{query or movie_id}'.",
            }

        sims = cosine_similarity(X[target_idx : target_idx + 1], X)[0]
        ranked_indices = np.argsort(-sims)

        # Fetch latest cluster membership to enrich recommendations
        latest_run = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).first()
        cluster_map = {}
        if latest_run:
            assigns = (
                db.query(MovieCluster)
                .filter(MovieCluster.training_run_id == latest_run.id)
                .all()
            )
            cluster_map = {a.movie_id: a.cluster_label for a in assigns}

        target_row = df.iloc[target_idx]
        target_mid = int(target_row["movieId"])
        target_genres = set(str(target_row["genres"]).split("|"))
        target_cluster = cluster_map.get(target_mid)

        neighbors = []
        for idx in ranked_indices:
            if idx == target_idx:
                continue
            row = df.iloc[idx]
            mid = int(row["movieId"])
            row_genres = [g for g in str(row["genres"]).split("|") if g and g != "(no genres listed)"]
            shared = sorted(list(target_genres.intersection(set(row_genres))))
            neighbor_cluster = cluster_map.get(mid)

            neighbors.append({
                "movie_id": mid,
                "title": str(row["title"]),
                "genres": row_genres,
                "shared_genres": shared,
                "avg_rating": round(float(row["avg_rating"]), 2),
                "rating_count": int(row["rating_count"]),
                "release_year": int(row["release_year"]),
                "duration_min": int(row["duration_min"]),
                "similarity": round(float(sims[idx]), 4),
                "similarity_pct": round(float(max(0.0, sims[idx]) * 100), 1),
                "cluster_label": neighbor_cluster,
                "same_cluster": target_cluster is not None and neighbor_cluster == target_cluster,
            })
            if len(neighbors) >= top_k:
                break

        return {
            "target": {
                "movie_id": target_mid,
                "title": str(target_row["title"]),
                "genres": sorted(list(target_genres)),
                "avg_rating": round(float(target_row["avg_rating"]), 2),
                "rating_count": int(target_row["rating_count"]),
                "release_year": int(target_row["release_year"]),
                "duration_min": int(target_row["duration_min"]),
                "cluster_label": target_cluster,
            },
            "neighbors": neighbors,
        }
