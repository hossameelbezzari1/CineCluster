import json
from typing import Dict, Any, List, Optional
import numpy as np
from sqlalchemy.orm import Session

from config.machine_learning import ML_CONFIG
from app.Models.TrainingRun import TrainingRun
from app.Models.MovieCluster import MovieCluster
from app.Services.PreprocessingService import PreprocessingService
from app.MachineLearning.Reduction.SVD import SVDReducer
from app.MachineLearning.Reduction.TSNE import TSNEReducer
from app.MachineLearning.Algorithms.KMeans import KMeansClusterer
from app.MachineLearning.Algorithms.Agglomerative import AgglomerativeClusterer
from app.MachineLearning.Algorithms.DBSCAN import DBSCANClusterer
from app.MachineLearning.Metrics.Silhouette import SilhouetteEvaluator


class ClusteringService:
    """Trains, persists, and inspects K-Means, Agglomerative, and DBSCAN clustering runs."""

    @staticmethod
    def list_runs(db: Session) -> List[Dict[str, Any]]:
        runs = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).all()
        return [r.to_dict() for r in runs]

    @classmethod
    def ensure_default_runs(cls, db: Session) -> None:
        if db.query(TrainingRun).count() > 0:
            return
        # Train all 3 required algorithms on boot so dashboard & evaluation are immediately rich
        cls.train(db, algorithm="kmeans", n_clusters=6, name="K-Means (k=6) — Baseline")
        cls.train(db, algorithm="agglomerative", n_clusters=6, linkage="ward", name="Agglomerative Ward (k=6)")
        cls.train(db, algorithm="dbscan", eps=1.75, min_samples=4, name="DBSCAN Density (eps=1.75)")

    @classmethod
    def train(
        cls,
        db: Session,
        algorithm: str = "kmeans",
        n_clusters: int = 6,
        svd_components: int = 10,
        tsne_perplexity: float = 30.0,
        linkage: str = "ward",
        eps: float = 1.75,
        min_samples: int = 4,
        genre_weight: float = 1.5,
        name: Optional[str] = None,
    ) -> Dict[str, Any]:
        algo = algorithm.lower().strip()
        if algo not in {"kmeans", "agglomerative", "dbscan"}:
            raise ValueError(f"Unsupported algorithm: {algorithm}")

        df, X, _, _ = PreprocessingService.build_feature_matrix(db, genre_weight=genre_weight)
        if df.empty:
            raise ValueError("No movies found in database. Import a dataset first.")

        svd = SVDReducer(n_components=svd_components, random_state=ML_CONFIG["random_state"])
        svd_res = svd.fit_transform(X)
        X_svd = svd_res["matrix"]

        tsne = TSNEReducer(perplexity=tsne_perplexity, random_state=ML_CONFIG["random_state"])
        tsne_res = tsne.fit_transform(X_svd)

        noise_count = 0
        params: Dict[str, Any] = {
            "svd_components": svd_res["n_components"],
            "tsne_perplexity": tsne_res["perplexity_used"],
            "genre_weight": genre_weight,
        }

        if algo == "kmeans":
            model = KMeansClusterer(n_clusters=n_clusters, random_state=ML_CONFIG["random_state"])
            res = model.fit_predict(X_svd)
            labels = res["labels"]
            n_found = res["n_clusters"]
            params["n_clusters"] = n_clusters
            params["inertia"] = res["inertia"]
        elif algo == "agglomerative":
            model = AgglomerativeClusterer(n_clusters=n_clusters, linkage=linkage)
            res = model.fit_predict(X_svd)
            labels = res["labels"]
            n_found = res["n_clusters"]
            params["n_clusters"] = n_clusters
            params["linkage"] = linkage
        else:
            model = DBSCANClusterer(eps=eps, min_samples=min_samples)
            res = model.fit_predict(X_svd)
            labels = res["labels"]
            n_found = res["n_clusters"]
            noise_count = res["noise_count"]
            params["eps"] = eps
            params["min_samples"] = min_samples

        metrics = SilhouetteEvaluator.evaluate(X_svd, labels)
        run_name = name or f"{algo.upper()} ({f'k={n_found}' if algo != 'dbscan' else f'eps={eps}'})"

        run = TrainingRun(
            name=run_name,
            algorithm=algo,
            n_clusters=n_found,
            params_json=json.dumps(params),
            reduction_method="svd+tsne",
            silhouette_score=metrics["silhouette_score"],
            davies_bouldin_score=metrics["davies_bouldin_score"],
            calinski_harabasz_score=metrics["calinski_harabasz_score"],
            n_movies=int(len(df)),
            noise_count=noise_count,
            status="completed",
        )
        db.add(run)
        db.flush()

        svd_2d = svd_res["coords_2d"]
        tsne_2d = tsne_res["coords_2d"]
        sample_scores = metrics["sample_scores"]

        mappings = []
        for idx, row in df.iterrows():
            mappings.append({
                "training_run_id": run.id,
                "movie_id": int(row["movieId"]),
                "cluster_label": int(labels[idx]),
                "svd_x": float(svd_2d[idx, 0]),
                "svd_y": float(svd_2d[idx, 1]),
                "tsne_x": float(tsne_2d[idx, 0]),
                "tsne_y": float(tsne_2d[idx, 1]),
                "silhouette_sample": float(sample_scores[idx]),
            })
        db.bulk_insert_mappings(MovieCluster, mappings)
        db.commit()
        db.refresh(run)

        return cls.get_run_details(db, run.id)

    @classmethod
    def get_run_details(cls, db: Session, run_id: int) -> Optional[Dict[str, Any]]:
        run = db.query(TrainingRun).filter(TrainingRun.id == run_id).first()
        if not run:
            return None

        df = PreprocessingService.load_movies_dataframe(db)
        assigns = (
            db.query(MovieCluster)
            .filter(MovieCluster.training_run_id == run_id)
            .all()
        )
        assign_map = {a.movie_id: a for a in assigns}

        valid_rows = df[df["movieId"].isin(assign_map.keys())].copy().reset_index(drop=True)
        labels = np.array([assign_map[int(mid)].cluster_label for mid in valid_rows["movieId"]])

        profiles = SilhouetteEvaluator.qualitative_profiles(valid_rows, labels, top_examples=6)

        # Add per-cluster average silhouette
        sil_by_cluster: Dict[int, List[float]] = {}
        for a in assigns:
            if a.silhouette_sample is not None:
                sil_by_cluster.setdefault(a.cluster_label, []).append(a.silhouette_sample)
        for p in profiles:
            cid = p["cluster_id"]
            scores = sil_by_cluster.get(cid, [])
            p["avg_silhouette"] = round(float(np.mean(scores)), 4) if scores else None

        points = []
        for _, row in valid_rows.iterrows():
            mid = int(row["movieId"])
            a = assign_map[mid]
            points.append({
                "movie_id": mid,
                "title": str(row["title"]),
                "genres": str(row["genres"]).split("|"),
                "avg_rating": round(float(row["avg_rating"]), 2),
                "rating_count": int(row["rating_count"]),
                "release_year": int(row["release_year"]),
                "duration_min": int(row["duration_min"]),
                "cluster_label": int(a.cluster_label),
                "svd_x": round(float(a.svd_x), 4),
                "svd_y": round(float(a.svd_y), 4),
                "tsne_x": round(float(a.tsne_x), 4),
                "tsne_y": round(float(a.tsne_y), 4),
                "silhouette_sample": round(float(a.silhouette_sample or 0.0), 4),
            })

        return {
            "run": run.to_dict(),
            "clusters": profiles,
            "points": points,
        }

    @staticmethod
    def delete_run(db: Session, run_id: int) -> bool:
        run = db.query(TrainingRun).filter(TrainingRun.id == run_id).first()
        if not run:
            return False
        db.delete(run)
        db.commit()
        return True
