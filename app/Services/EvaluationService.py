from typing import Dict, Any
from sqlalchemy.orm import Session

from config.machine_learning import ML_CONFIG
from app.Models.TrainingRun import TrainingRun
from app.Services.PreprocessingService import PreprocessingService
from app.Services.ClusteringService import ClusteringService
from app.MachineLearning.Reduction.SVD import SVDReducer
from app.MachineLearning.Algorithms.KMeans import KMeansClusterer


class EvaluationService:
    """Compares clustering algorithms via Silhouette, Davies-Bouldin, Calinski-Harabasz, and Elbow analysis."""

    @staticmethod
    def get_evaluation_summary(db: Session) -> Dict[str, Any]:
        runs = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).all()
        runs_data = [r.to_dict() for r in runs]

        best_run = None
        scored = [r for r in runs_data if r["silhouette_score"] is not None]
        if scored:
            best_run = max(scored, key=lambda x: x["silhouette_score"])

        # Compute K-Means Elbow & Silhouette sweep (k=2..10)
        df, X, _, _ = PreprocessingService.build_feature_matrix(db)
        elbow = []
        if not df.empty and len(df) >= 12:
            svd = SVDReducer(n_components=10, random_state=ML_CONFIG["random_state"])
            X_svd = svd.fit_transform(X)["matrix"]
            elbow = KMeansClusterer.elbow_analysis(
                X_svd, k_min=2, k_max=min(10, len(df) - 1), random_state=ML_CONFIG["random_state"]
            )

        best_profiles = []
        if best_run:
            details = ClusteringService.get_run_details(db, best_run["id"])
            if details:
                best_profiles = details["clusters"]

        return {
            "runs": runs_data,
            "best_run": best_run,
            "elbow_curve": elbow,
            "best_run_clusters": best_profiles,
        }
