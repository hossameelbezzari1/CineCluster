from typing import Dict, Any
from sqlalchemy.orm import Session

from config.machine_learning import ML_CONFIG
from app.Models.TrainingRun import TrainingRun
from app.Models.MovieCluster import MovieCluster
from app.Services.PreprocessingService import PreprocessingService
from app.MachineLearning.Reduction.SVD import SVDReducer
from app.MachineLearning.Reduction.TSNE import TSNEReducer


class ReductionService:
    """Computes SVD and t-SNE dimensionality reductions for visualization and clustering."""

    @staticmethod
    def compute_reduction(
        db: Session,
        n_components: int = 10,
        perplexity: float = 30.0,
        run_id: int | None = None,
    ) -> Dict[str, Any]:
        df, X, feature_names, _ = PreprocessingService.build_feature_matrix(db)
        if df.empty:
            return {"status": "empty", "points": []}

        svd = SVDReducer(n_components=n_components, random_state=ML_CONFIG["random_state"])
        svd_res = svd.fit_transform(X)

        tsne = TSNEReducer(perplexity=perplexity, random_state=ML_CONFIG["random_state"])
        tsne_res = tsne.fit_transform(svd_res["matrix"])

        # Attach cluster labels from specified or latest run
        cluster_map = {}
        target_run = (
            db.query(TrainingRun).filter(TrainingRun.id == run_id).first()
            if run_id
            else db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).first()
        )
        if target_run:
            assigns = (
                db.query(MovieCluster)
                .filter(MovieCluster.training_run_id == target_run.id)
                .all()
            )
            cluster_map = {a.movie_id: a.cluster_label for a in assigns}

        points = []
        svd_2d = svd_res["coords_2d"]
        tsne_2d = tsne_res["coords_2d"]
        for i, row in df.iterrows():
            mid = int(row["movieId"])
            points.append({
                "movie_id": mid,
                "title": str(row["title"]),
                "genres": str(row["genres"]).split("|"),
                "avg_rating": round(float(row["avg_rating"]), 2),
                "rating_count": int(row["rating_count"]),
                "release_year": int(row["release_year"]),
                "duration_min": int(row["duration_min"]),
                "svd_x": round(float(svd_2d[i, 0]), 4),
                "svd_y": round(float(svd_2d[i, 1]), 4),
                "tsne_x": round(float(tsne_2d[i, 0]), 4),
                "tsne_y": round(float(tsne_2d[i, 1]), 4),
                "cluster_label": cluster_map.get(mid, 0),
            })

        return {
            "status": "completed",
            "n_movies": int(len(df)),
            "original_dimensions": int(X.shape[1]),
            "svd": {
                "n_components": svd_res["n_components"],
                "explained_variance_ratio": svd_res["explained_variance_ratio"],
                "cumulative_variance": svd_res["cumulative_variance"],
                "total_explained_variance": svd_res["total_explained_variance"],
            },
            "tsne": {
                "perplexity_used": tsne_res["perplexity_used"],
                "kl_divergence": tsne_res.get("kl_divergence", 0.0),
            },
            "training_run_id": target_run.id if target_run else None,
            "points": points,
        }
