"""Generates dynamic AI collections strictly from the currently published clustering model."""
from collections import Counter
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session

from app.Models.Movie import Movie
from app.Models.MovieCluster import MovieCluster
from app.Models.MovieMetadata import MovieMetadata
from app.Services.ModelPublishingService import ModelPublishingService


def enrich_movie_dict(movie: Movie, meta: Optional[MovieMetadata] = None, cluster_label: Optional[int] = None) -> Dict[str, Any]:
    d = movie.to_dict()
    if cluster_label is not None:
        d["cluster_label"] = cluster_label
    if meta:
        md = meta.to_dict()
        d["poster_url"] = md["poster_url"]
        d["backdrop_url"] = md["backdrop_url"]
        d["overview"] = md["overview"]
        d["original_title"] = md["original_title"]
        d["release_date"] = md["release_date"]
        d["original_language"] = md["original_language"]
        d["trailer_key"] = md["trailer_key"]
        d["cast"] = md["cast"]
        d["director"] = md["director"]
        d["runtime_source"] = md["runtime_source"]
        if md["runtime"]:
            d["duration_min"] = md["runtime"]
    else:
        d["poster_url"] = None
        d["backdrop_url"] = None
        d["overview"] = None
        d["original_title"] = movie.clean_title
        d["release_date"] = str(movie.release_year) if movie.release_year else None
        d["original_language"] = None
        d["trailer_key"] = None
        d["cast"] = []
        d["director"] = None
        d["runtime_source"] = "synthetic"
    return d


def _build_collection_name(top_genres: List[str], avg_rating: float, avg_year: float, avg_popularity: float) -> str:
    if not top_genres:
        return "Sélection Éclectique"
    g1 = top_genres[0]
    g2 = top_genres[1] if len(top_genres) > 1 else None
    if avg_year < 1995:
        prefix = "Classiques"
        return f"{prefix} {g1}" + (f" & {g2}" if g2 else "")
    if avg_rating >= 4.15:
        return f"{g1}" + (f" & {g2}" if g2 else "") + " — Plébiscités"
    if avg_popularity >= 120:
        return f"Blockbusters {g1}" + (f" & {g2}" if g2 else "")
    return f"{g1} & {g2}" if g2 else f"Univers {g1}"


def _build_collection_description(
    top_genres: List[str], count: int, avg_rating: float, avg_duration: float, avg_year: float
) -> str:
    genres_str = ", ".join(top_genres[:3]) if top_genres else "genres variés"
    return (
        f"Famille générée par clustering regroupant {count} films dominés par {genres_str}, "
        f"avec une note moyenne MovieLens de {avg_rating:.2f}/5, une durée moyenne de {int(round(avg_duration))} min "
        f"et une époque centrale autour de {int(round(avg_year))}."
    )


class CollectionService:
    @staticmethod
    def list_collections(db: Session) -> Dict[str, Any]:
        run = ModelPublishingService.get_published_run(db)
        if not run:
            return {"published_model": None, "collections": [], "noise": None}

        assignments = (
            db.query(MovieCluster)
            .filter(MovieCluster.training_run_id == run.id)
            .all()
        )
        movie_ids = [a.movie_id for a in assignments]
        movies = db.query(Movie).filter(Movie.movie_id.in_(movie_ids)).all()
        movie_map = {m.movie_id: m for m in movies}
        metas = db.query(MovieMetadata).filter(MovieMetadata.movie_id.in_(movie_ids)).all()
        meta_map = {m.movie_id: m for m in metas}

        grouped: Dict[int, List[Movie]] = {}
        for a in assignments:
            m = movie_map.get(a.movie_id)
            if m:
                grouped.setdefault(a.cluster_label, []).append(m)

        collections = []
        noise_info = None

        for label in sorted(grouped.keys()):
            items = grouped[label]
            if label == -1:
                noise_info = {
                    "cluster_id": -1,
                    "name": "Points atypiques (Bruit DBSCAN)",
                    "size": len(items),
                    "description": (
                        "Films isolés par DBSCAN ne rejoignant aucun groupe dense. "
                        "Traités séparément pour préserver la cohérence des collections."
                    ),
                    "sample_movies": [
                        enrich_movie_dict(m, meta_map.get(m.movie_id), -1)
                        for m in sorted(items, key=lambda x: x.rating_count, reverse=True)[:6]
                    ],
                }
                continue

            genre_counter: Counter[str] = Counter()
            for m in items:
                for g in [x for x in m.genres_raw.split("|") if x and x != "(no genres listed)"]:
                    genre_counter[g] += 1

            top_genres_pairs = genre_counter.most_common(4)
            top_genre_names = [g for g, _ in top_genres_pairs]
            avg_rating = sum(m.avg_rating for m in items) / len(items)
            avg_pop = sum(m.rating_count for m in items) / len(items)
            avg_dur = sum(m.duration_min for m in items) / len(items)
            years = [m.release_year for m in items if m.release_year]
            avg_year = sum(years) / len(years) if years else 2000

            rep_movies = sorted(items, key=lambda x: (x.rating_count * x.avg_rating), reverse=True)[:6]
            collections.append({
                "cluster_id": label,
                "name": _build_collection_name(top_genre_names, avg_rating, avg_year, avg_pop),
                "description": _build_collection_description(top_genre_names, len(items), avg_rating, avg_dur, avg_year),
                "size": len(items),
                "avg_rating": round(avg_rating, 2),
                "avg_popularity": round(avg_pop, 1),
                "avg_duration": round(avg_dur, 0),
                "avg_year": int(round(avg_year)),
                "dominant_genres": [
                    {"genre": g, "count": cnt, "share": round((cnt / len(items)) * 100, 1)}
                    for g, cnt in top_genres_pairs
                ],
                "representative_movies": [
                    enrich_movie_dict(m, meta_map.get(m.movie_id), label) for m in rep_movies
                ],
            })

        collections.sort(key=lambda c: c["size"], reverse=True)
        return {
            "published_model": run.to_dict(),
            "collections": collections,
            "noise": noise_info,
        }

    @classmethod
    def get_collection_detail(
        cls,
        db: Session,
        cluster_id: int,
        search: Optional[str] = None,
        sort_by: str = "rating_count",
        sort_dir: str = "desc",
    ) -> Optional[Dict[str, Any]]:
        summary = cls.list_collections(db)
        run = ModelPublishingService.get_published_run(db)
        if not run:
            return None

        col_meta = next((c for c in summary["collections"] if c["cluster_id"] == cluster_id), None)
        if col_meta is None and cluster_id == -1 and summary["noise"]:
            col_meta = summary["noise"]
        if col_meta is None:
            return None

        assignments = (
            db.query(MovieCluster)
            .filter(MovieCluster.training_run_id == run.id, MovieCluster.cluster_label == cluster_id)
            .all()
        )
        mids = [a.movie_id for a in assignments]
        movies = db.query(Movie).filter(Movie.movie_id.in_(mids)).all()
        metas = db.query(MovieMetadata).filter(MovieMetadata.movie_id.in_(mids)).all()
        meta_map = {m.movie_id: m for m in metas}

        if search and search.strip():
            q = search.strip().lower()
            movies = [m for m in movies if q in m.title.lower() or q in m.genres_raw.lower()]

        reverse = sort_dir.lower() != "asc"
        key_map = {
            "rating_count": lambda m: m.rating_count,
            "avg_rating": lambda m: m.avg_rating,
            "release_year": lambda m: m.release_year or 0,
            "duration_min": lambda m: m.duration_min,
            "title": lambda m: m.clean_title.lower(),
        }
        movies.sort(key=key_map.get(sort_by, key_map["rating_count"]), reverse=reverse)

        related = [c for c in summary["collections"] if c["cluster_id"] != cluster_id][:3]
        return {
            "published_model": summary["published_model"],
            "collection": col_meta,
            "movies": [enrich_movie_dict(m, meta_map.get(m.movie_id), cluster_id) for m in movies],
            "related_collections": related,
        }
