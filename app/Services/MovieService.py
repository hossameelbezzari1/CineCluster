from typing import Optional, Dict, Any
from sqlalchemy import desc, asc
from sqlalchemy.orm import Session, joinedload

from app.Models.Movie import Movie
from app.Models.Genre import Genre
from app.Models.Tag import Tag
from app.Models.TrainingRun import TrainingRun
from app.Models.MovieCluster import MovieCluster


class MovieService:
    """Queries and formats movies, genres, ratings stats, and cluster memberships."""

    @staticmethod
    def list_movies(
        db: Session,
        search: Optional[str] = None,
        genre: Optional[str] = None,
        sort_by: str = "rating_count",
        sort_dir: str = "desc",
        page: int = 1,
        per_page: int = 24,
    ) -> Dict[str, Any]:
        query = db.query(Movie).options(joinedload(Movie.genres))

        if search:
            like = f"%{search.strip()}%"
            query = query.filter(Movie.title.ilike(like))

        if genre and genre != "all":
            query = query.filter(Movie.genres_raw.ilike(f"%{genre}%"))

        sort_map = {
            "title": Movie.title,
            "avg_rating": Movie.avg_rating,
            "rating_count": Movie.rating_count,
            "release_year": Movie.release_year,
            "duration_min": Movie.duration_min,
        }
        sort_col = sort_map.get(sort_by, Movie.rating_count)
        order_expr = asc(sort_col) if sort_dir == "asc" else desc(sort_col)

        total = query.count()
        items = (
            query.order_by(order_expr)
            .offset((max(1, page) - 1) * per_page)
            .limit(per_page)
            .all()
        )

        latest_run = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).first()
        cluster_map = {}
        if latest_run:
            assigns = (
                db.query(MovieCluster)
                .filter(MovieCluster.training_run_id == latest_run.id)
                .all()
            )
            cluster_map = {a.movie_id: a.cluster_label for a in assigns}

        movies_out = []
        for m in items:
            d = m.to_dict()
            d["cluster_label"] = cluster_map.get(m.movie_id)
            movies_out.append(d)

        genres_list = [g.name for g in db.query(Genre).order_by(Genre.name.asc()).all()]

        return {
            "data": movies_out,
            "meta": {
                "total": total,
                "page": page,
                "per_page": per_page,
                "total_pages": max(1, (total + per_page - 1) // per_page),
            },
            "genres": genres_list,
        }

    @staticmethod
    def get_movie(db: Session, movie_id: int) -> Optional[Dict[str, Any]]:
        movie = (
            db.query(Movie)
            .options(joinedload(Movie.genres))
            .filter(Movie.movie_id == movie_id)
            .first()
        )
        if not movie:
            return None

        tags = [t.tag for t in db.query(Tag).filter(Tag.movie_id == movie_id).limit(20).all()]
        latest_run = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).first()
        assignment = None
        if latest_run:
            mc = (
                db.query(MovieCluster)
                .filter(
                    MovieCluster.training_run_id == latest_run.id,
                    MovieCluster.movie_id == movie_id,
                )
                .first()
            )
            if mc:
                assignment = {
                    "training_run_id": latest_run.id,
                    "training_run_name": latest_run.name,
                    "algorithm": latest_run.algorithm,
                    "cluster_label": mc.cluster_label,
                    "svd_x": round(mc.svd_x, 4),
                    "svd_y": round(mc.svd_y, 4),
                    "tsne_x": round(mc.tsne_x, 4),
                    "tsne_y": round(mc.tsne_y, 4),
                    "silhouette_sample": round(mc.silhouette_sample, 4) if mc.silhouette_sample is not None else None,
                }

        data = movie.to_dict()
        data["tags"] = sorted(list(set(tags)))
        data["cluster_assignment"] = assignment
        return data
