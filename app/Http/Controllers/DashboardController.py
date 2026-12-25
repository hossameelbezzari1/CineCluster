from fastapi import Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from config.database import get_db
from app.Models.Movie import Movie
from app.Models.Genre import Genre
from app.Models.Rating import Rating
from app.Models.Dataset import Dataset
from app.Models.TrainingRun import TrainingRun
from app.Services.ClusteringService import ClusteringService


class DashboardController:
    @staticmethod
    def index(db: Session = Depends(get_db)):
        movies_count = db.query(Movie).count()
        genres_count = db.query(Genre).count()
        ratings_count = db.query(Rating).count()
        datasets_count = db.query(Dataset).count()
        runs = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).all()

        avg_rating = db.query(func.avg(Movie.avg_rating)).scalar() or 0.0
        avg_duration = db.query(func.avg(Movie.duration_min)).scalar() or 0.0

        best_run = None
        scored = [r for r in runs if r.silhouette_score is not None]
        if scored:
            best = max(scored, key=lambda r: r.silhouette_score or -1.0)
            best_run = best.to_dict()

        latest_details = ClusteringService.get_run_details(db, runs[0].id) if runs else None

        top_movies = (
            db.query(Movie)
            .order_by(Movie.rating_count.desc(), Movie.avg_rating.desc())
            .limit(6)
            .all()
        )

        return {
            "kpis": {
                "movies_count": movies_count,
                "genres_count": genres_count,
                "ratings_count": ratings_count,
                "datasets_count": datasets_count,
                "training_runs_count": len(runs),
                "avg_rating": round(float(avg_rating), 2),
                "avg_duration": round(float(avg_duration), 1),
                "best_silhouette": best_run["silhouette_score"] if best_run else None,
            },
            "best_run": best_run,
            "recent_runs": [r.to_dict() for r in runs[:5]],
            "latest_clusters": latest_details["clusters"] if latest_details else [],
            "latest_points": latest_details["points"] if latest_details else [],
            "top_movies": [m.to_dict() for m in top_movies],
        }
