"""Public discovery catalog, homepage carousels, movie details, and search service."""
from typing import Dict, Any, Optional, List
from sqlalchemy.orm import Session

from app.Models.Movie import Movie
from app.Models.Genre import Genre
from app.Models.Tag import Tag
from app.Models.MovieCluster import MovieCluster
from app.Models.MovieMetadata import MovieMetadata
from app.Models.UserFavorite import UserFavorite
from app.Models.UserWatchlist import UserWatchlist
from app.Models.UserRating import UserRating
from app.Models.UserHistory import UserHistory
from app.Services.ModelPublishingService import ModelPublishingService
from app.Services.CollectionService import CollectionService, enrich_movie_dict
from app.Services.RecommendationService import RecommendationService
from app.Services.PersonalizedRecommendationService import PersonalizedRecommendationService


class DiscoverService:
    @staticmethod
    def _get_published_cluster_map(db: Session) -> tuple[Optional[Any], Dict[int, MovieCluster]]:
        run = ModelPublishingService.get_published_run(db)
        if not run:
            return None, {}
        assigns = db.query(MovieCluster).filter(MovieCluster.training_run_id == run.id).all()
        return run, {a.movie_id: a for a in assigns}

    @classmethod
    def get_home(cls, db: Session, user_id: Optional[int] = None) -> Dict[str, Any]:
        run, cluster_map = cls._get_published_cluster_map(db)
        all_movies = db.query(Movie).all()
        metas = {m.movie_id: m for m in db.query(MovieMetadata).all()}

        def pack(items: List[Movie]) -> List[Dict[str, Any]]:
            return [
                enrich_movie_dict(
                    m,
                    metas.get(m.movie_id),
                    cluster_map[m.movie_id].cluster_label if m.movie_id in cluster_map else None,
                )
                for m in items
            ]

        popular = sorted(all_movies, key=lambda m: m.rating_count, reverse=True)[:14]
        top_rated = sorted([m for m in all_movies if m.rating_count >= 10] or all_movies, key=lambda m: m.avg_rating, reverse=True)[:14]
        recent = sorted(all_movies, key=lambda m: (m.release_year or 0, m.avg_rating), reverse=True)[:14]
        hidden_gems = sorted(
            [m for m in all_movies if m.avg_rating >= 3.9 and m.rating_count <= 80] or top_rated,
            key=lambda m: m.avg_rating,
            reverse=True,
        )[:14]

        # Hero: pick a high-rated popular film (preferring one with backdrop if TMDB synced)
        hero_candidates = [m for m in popular[:10] if m.movie_id in metas and metas[m.movie_id].backdrop_path]
        hero_movie = hero_candidates[0] if hero_candidates else (popular[0] if popular else None)

        collections_data = CollectionService.list_collections(db)

        my_list: List[Dict[str, Any]] = []
        continue_exploring: List[Dict[str, Any]] = []
        recommended_for_you: Dict[str, Any] = {"mode": "guest", "recommendations": []}

        if user_id:
            wl_ids = [
                w.movie_id
                for w in db.query(UserWatchlist)
                .filter(UserWatchlist.user_id == user_id)
                .order_by(UserWatchlist.created_at.desc())
                .limit(14)
                .all()
            ]
            m_map = {m.movie_id: m for m in all_movies}
            my_list = pack([m_map[mid] for mid in wl_ids if mid in m_map])

            hist_rows = (
                db.query(UserHistory)
                .filter(UserHistory.user_id == user_id)
                .order_by(UserHistory.created_at.desc())
                .limit(12)
                .all()
            )
            seen_h = []
            for h in hist_rows:
                if h.movie_id not in seen_h and h.movie_id in m_map:
                    seen_h.append(h.movie_id)
            continue_exploring = pack([m_map[mid] for mid in seen_h])
            recommended_for_you = PersonalizedRecommendationService.for_user(db, user_id, top_k=12)

        return {
            "hero": pack([hero_movie])[0] if hero_movie else None,
            "published_model": run.to_dict() if run else None,
            "sections": {
                "popular": pack(popular),
                "top_rated": pack(top_rated),
                "recent": pack(recent),
                "hidden_gems": pack(hidden_gems),
                "my_list": my_list,
                "continue_exploring": continue_exploring,
            },
            "collections": collections_data["collections"],
            "recommended_for_you": recommended_for_you,
        }

    @classmethod
    def browse_movies(
        cls,
        db: Session,
        search: Optional[str] = None,
        genres: Optional[List[str]] = None,
        year_min: Optional[int] = None,
        year_max: Optional[int] = None,
        rating_min: Optional[float] = None,
        rating_max: Optional[float] = None,
        duration_min: Optional[int] = None,
        duration_max: Optional[int] = None,
        min_popularity: Optional[int] = None,
        cluster_id: Optional[int] = None,
        sort_by: str = "rating_count",
        sort_dir: str = "desc",
        page: int = 1,
        per_page: int = 24,
    ) -> Dict[str, Any]:
        run, cluster_map = cls._get_published_cluster_map(db)
        movies = db.query(Movie).all()
        metas = {m.movie_id: m for m in db.query(MovieMetadata).all()}

        if search and search.strip():
            q = search.strip().lower()
            movies = [m for m in movies if q in m.title.lower() or q in m.genres_raw.lower()]

        if genres:
            wanted = {g.strip().lower() for g in genres if g.strip() and g.strip().lower() != "all"}
            if wanted:
                movies = [
                    m for m in movies
                    if wanted.issubset({g.lower() for g in m.genres_raw.split("|")})
                ]

        if year_min is not None:
            movies = [m for m in movies if (m.release_year or 0) >= year_min]
        if year_max is not None:
            movies = [m for m in movies if (m.release_year or 9999) <= year_max]
        if rating_min is not None:
            movies = [m for m in movies if m.avg_rating >= rating_min]
        if rating_max is not None:
            movies = [m for m in movies if m.avg_rating <= rating_max]
        if duration_min is not None:
            movies = [m for m in movies if m.duration_min >= duration_min]
        if duration_max is not None:
            movies = [m for m in movies if m.duration_min <= duration_max]
        if min_popularity is not None:
            movies = [m for m in movies if m.rating_count >= min_popularity]
        if cluster_id is not None:
            movies = [
                m for m in movies
                if m.movie_id in cluster_map and cluster_map[m.movie_id].cluster_label == cluster_id
            ]

        reverse = sort_dir.lower() != "asc"
        key_map = {
            "rating_count": lambda m: m.rating_count,
            "popularity": lambda m: m.rating_count,
            "avg_rating": lambda m: m.avg_rating,
            "release_year": lambda m: m.release_year or 0,
            "duration_min": lambda m: m.duration_min,
            "title": lambda m: m.clean_title.lower(),
        }
        movies.sort(key=key_map.get(sort_by, key_map["rating_count"]), reverse=reverse)

        total = len(movies)
        page = max(1, page)
        per_page = max(1, min(per_page, 60))
        start = (page - 1) * per_page
        slice_movies = movies[start : start + per_page]

        all_genres = [g.name for g in db.query(Genre).order_by(Genre.name.asc()).all()]
        collections = CollectionService.list_collections(db)["collections"]

        return {
            "data": [
                enrich_movie_dict(
                    m,
                    metas.get(m.movie_id),
                    cluster_map[m.movie_id].cluster_label if m.movie_id in cluster_map else None,
                )
                for m in slice_movies
            ],
            "meta": {
                "total": total,
                "page": page,
                "per_page": per_page,
                "total_pages": max(1, (total + per_page - 1) // per_page),
            },
            "genres": all_genres,
            "clusters": [{"cluster_id": c["cluster_id"], "name": c["name"]} for c in collections],
            "published_model": run.to_dict() if run else None,
        }

    @classmethod
    def get_movie_detail(cls, db: Session, movie_id: int, user_id: Optional[int] = None) -> Optional[Dict[str, Any]]:
        movie = db.query(Movie).filter(Movie.movie_id == movie_id).first()
        if not movie:
            return None

        meta = db.query(MovieMetadata).filter(MovieMetadata.movie_id == movie_id).first()
        run, cluster_map = cls._get_published_cluster_map(db)
        assign = cluster_map.get(movie_id)
        cluster_label = assign.cluster_label if assign else None

        detail = enrich_movie_dict(movie, meta, cluster_label)
        tags = [t.tag for t in db.query(Tag).filter(Tag.movie_id == movie_id).limit(20).all()]
        detail["tags"] = sorted(list(set(tags)))

        if assign and run:
            detail["cluster_assignment"] = {
                "training_run_id": run.id,
                "training_run_name": run.name,
                "algorithm": run.algorithm,
                "cluster_label": assign.cluster_label,
                "silhouette_sample": round(float(assign.silhouette_sample), 4) if assign.silhouette_sample is not None else None,
            }
        else:
            detail["cluster_assignment"] = None

        # Similar movies via cosine similarity
        recs = RecommendationService.suggest_neighbors(db, movie_id=movie_id, top_k=8)
        metas_map = {m.movie_id: m for m in db.query(MovieMetadata).all()}
        similar_movies = []
        for n in recs.get("neighbors", []):
            nm = metas_map.get(n["movie_id"])
            similar_movies.append({
                **n,
                "poster_url": nm.to_dict()["poster_url"] if nm else None,
                "backdrop_url": nm.to_dict()["backdrop_url"] if nm else None,
                "cosine_similarity": n["similarity"],
            })

        # Same-cluster movies
        same_cluster_movies = []
        if cluster_label is not None and cluster_label != -1:
            same_mids = [
                mid for mid, a in cluster_map.items()
                if a.cluster_label == cluster_label and mid != movie_id
            ]
            sc_objs = (
                db.query(Movie)
                .filter(Movie.movie_id.in_(same_mids))
                .order_by(Movie.rating_count.desc())
                .limit(8)
                .all()
            )
            same_cluster_movies = [enrich_movie_dict(m, metas_map.get(m.movie_id), cluster_label) for m in sc_objs]

        # User personal state + log detail_view history
        user_state = {"in_watchlist": False, "is_favorite": False, "user_rating": None}
        if user_id:
            user_state["in_watchlist"] = (
                db.query(UserWatchlist)
                .filter(UserWatchlist.user_id == user_id, UserWatchlist.movie_id == movie_id)
                .first()
                is not None
            )
            user_state["is_favorite"] = (
                db.query(UserFavorite)
                .filter(UserFavorite.user_id == user_id, UserFavorite.movie_id == movie_id)
                .first()
                is not None
            )
            ur = (
                db.query(UserRating)
                .filter(UserRating.user_id == user_id, UserRating.movie_id == movie_id)
                .first()
            )
            user_state["user_rating"] = ur.rating if ur else None

            db.add(UserHistory(user_id=user_id, movie_id=movie_id, event_type="detail_view"))
            db.commit()

        return {
            "movie": detail,
            "user_state": user_state,
            "similar_movies": similar_movies,
            "same_cluster_movies": same_cluster_movies,
        }

    @classmethod
    def search(cls, db: Session, q: str, limit: int = 24) -> Dict[str, Any]:
        query = (q or "").strip().lower()
        if not query:
            return {"query": "", "results": [], "genres_matched": []}

        _, cluster_map = cls._get_published_cluster_map(db)
        movies = db.query(Movie).all()
        metas = {m.movie_id: m for m in db.query(MovieMetadata).all()}

        scored = []
        for m in movies:
            meta = metas.get(m.movie_id)
            score = 0
            if query in m.title.lower():
                score += 5 if m.clean_title.lower().startswith(query) else 3
            if query in m.genres_raw.lower():
                score += 2
            if meta:
                md = meta.to_dict()
                if md.get("director") and query in md["director"].lower():
                    score += 3
                if any(query in (c.get("name") or "").lower() for c in md.get("cast", [])):
                    score += 2
                if md.get("overview") and query in md["overview"].lower():
                    score += 1
            if score > 0:
                scored.append((score, m.rating_count, m))

        scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
        matched_genres = [
            g.name for g in db.query(Genre).all() if query in g.name.lower()
        ]
        return {
            "query": q,
            "results": [
                enrich_movie_dict(
                    m,
                    metas.get(m.movie_id),
                    cluster_map[m.movie_id].cluster_label if m.movie_id in cluster_map else None,
                )
                for _, _, m in scored[:limit]
            ],
            "genres_matched": matched_genres,
        }
