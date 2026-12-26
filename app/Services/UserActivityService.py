"""Manages user watchlist, favorites, personal ratings, viewing history, profile stats, and preferences."""
import json
from collections import Counter
from typing import Dict, Any, List
from sqlalchemy.orm import Session

from app.Models.User import User
from app.Models.Movie import Movie
from app.Models.MovieMetadata import MovieMetadata
from app.Models.UserWatchlist import UserWatchlist
from app.Models.UserFavorite import UserFavorite
from app.Models.UserRating import UserRating
from app.Models.UserHistory import UserHistory
from app.Models.UserPreference import UserPreference
from app.Services.CollectionService import enrich_movie_dict
from app.Services.AuthService import AuthService


class UserActivityService:
    @staticmethod
    def _ensure_movie_exists(db: Session, movie_id: int) -> Movie:
        movie = db.query(Movie).filter(Movie.movie_id == movie_id).first()
        if not movie:
            raise ValueError("Movie not found.")
        return movie

    # Watchlist
    @staticmethod
    def get_watchlist(db: Session, user_id: int) -> List[Dict[str, Any]]:
        rows = (
            db.query(UserWatchlist)
            .filter(UserWatchlist.user_id == user_id)
            .order_by(UserWatchlist.created_at.desc())
            .all()
        )
        mids = [r.movie_id for r in rows]
        movies = {m.movie_id: m for m in db.query(Movie).filter(Movie.movie_id.in_(mids)).all()}
        metas = {m.movie_id: m for m in db.query(MovieMetadata).filter(MovieMetadata.movie_id.in_(mids)).all()}
        out = []
        for r in rows:
            m = movies.get(r.movie_id)
            if m:
                d = enrich_movie_dict(m, metas.get(r.movie_id))
                d["added_at"] = r.created_at.isoformat() if r.created_at else None
                out.append(d)
        return out

    @classmethod
    def add_watchlist(cls, db: Session, user_id: int, movie_id: int) -> Dict[str, Any]:
        cls._ensure_movie_exists(db, movie_id)
        existing = (
            db.query(UserWatchlist)
            .filter(UserWatchlist.user_id == user_id, UserWatchlist.movie_id == movie_id)
            .first()
        )
        if not existing:
            db.add(UserWatchlist(user_id=user_id, movie_id=movie_id))
            db.commit()
        return {"in_watchlist": True, "movie_id": movie_id}

    @staticmethod
    def remove_watchlist(db: Session, user_id: int, movie_id: int) -> Dict[str, Any]:
        db.query(UserWatchlist).filter(
            UserWatchlist.user_id == user_id, UserWatchlist.movie_id == movie_id
        ).delete()
        db.commit()
        return {"in_watchlist": False, "movie_id": movie_id}

    # Favorites
    @staticmethod
    def get_favorites(db: Session, user_id: int) -> List[Dict[str, Any]]:
        rows = (
            db.query(UserFavorite)
            .filter(UserFavorite.user_id == user_id)
            .order_by(UserFavorite.created_at.desc())
            .all()
        )
        mids = [r.movie_id for r in rows]
        movies = {m.movie_id: m for m in db.query(Movie).filter(Movie.movie_id.in_(mids)).all()}
        metas = {m.movie_id: m for m in db.query(MovieMetadata).filter(MovieMetadata.movie_id.in_(mids)).all()}
        out = []
        for r in rows:
            m = movies.get(r.movie_id)
            if m:
                d = enrich_movie_dict(m, metas.get(r.movie_id))
                d["liked_at"] = r.created_at.isoformat() if r.created_at else None
                out.append(d)
        return out

    @classmethod
    def add_favorite(cls, db: Session, user_id: int, movie_id: int) -> Dict[str, Any]:
        cls._ensure_movie_exists(db, movie_id)
        existing = (
            db.query(UserFavorite)
            .filter(UserFavorite.user_id == user_id, UserFavorite.movie_id == movie_id)
            .first()
        )
        if not existing:
            db.add(UserFavorite(user_id=user_id, movie_id=movie_id))
            db.commit()
        return {"is_favorite": True, "movie_id": movie_id}

    @staticmethod
    def remove_favorite(db: Session, user_id: int, movie_id: int) -> Dict[str, Any]:
        db.query(UserFavorite).filter(
            UserFavorite.user_id == user_id, UserFavorite.movie_id == movie_id
        ).delete()
        db.commit()
        return {"is_favorite": False, "movie_id": movie_id}

    # Personal Ratings (separate from MovieLens ratings)
    @staticmethod
    def get_ratings(db: Session, user_id: int) -> List[Dict[str, Any]]:
        rows = (
            db.query(UserRating)
            .filter(UserRating.user_id == user_id)
            .order_by(UserRating.updated_at.desc())
            .all()
        )
        mids = [r.movie_id for r in rows]
        movies = {m.movie_id: m for m in db.query(Movie).filter(Movie.movie_id.in_(mids)).all()}
        metas = {m.movie_id: m for m in db.query(MovieMetadata).filter(MovieMetadata.movie_id.in_(mids)).all()}
        out = []
        for r in rows:
            m = movies.get(r.movie_id)
            if m:
                d = enrich_movie_dict(m, metas.get(r.movie_id))
                d["user_rating"] = r.rating
                d["rated_at"] = r.updated_at.isoformat() if r.updated_at else None
                out.append(d)
        return out

    @classmethod
    def upsert_rating(cls, db: Session, user_id: int, movie_id: int, rating: float) -> Dict[str, Any]:
        cls._ensure_movie_exists(db, movie_id)
        if rating < 1.0 or rating > 5.0:
            raise ValueError("Rating must be between 1 and 5.")
        row = (
            db.query(UserRating)
            .filter(UserRating.user_id == user_id, UserRating.movie_id == movie_id)
            .first()
        )
        if row:
            row.rating = float(rating)
        else:
            row = UserRating(user_id=user_id, movie_id=movie_id, rating=float(rating))
            db.add(row)
        db.commit()
        return {"movie_id": movie_id, "user_rating": float(rating)}

    @staticmethod
    def delete_rating(db: Session, user_id: int, movie_id: int) -> Dict[str, Any]:
        db.query(UserRating).filter(
            UserRating.user_id == user_id, UserRating.movie_id == movie_id
        ).delete()
        db.commit()
        return {"deleted": True, "movie_id": movie_id}

    # History
    @staticmethod
    def get_history(db: Session, user_id: int) -> List[Dict[str, Any]]:
        rows = (
            db.query(UserHistory)
            .filter(UserHistory.user_id == user_id)
            .order_by(UserHistory.created_at.desc())
            .limit(60)
            .all()
        )
        mids = list({r.movie_id for r in rows})
        movies = {m.movie_id: m for m in db.query(Movie).filter(Movie.movie_id.in_(mids)).all()}
        metas = {m.movie_id: m for m in db.query(MovieMetadata).filter(MovieMetadata.movie_id.in_(mids)).all()}
        out = []
        for r in rows:
            m = movies.get(r.movie_id)
            if m:
                out.append({
                    "history_id": r.id,
                    "event_type": r.event_type,
                    "viewed_at": r.created_at.isoformat() if r.created_at else None,
                    "movie": enrich_movie_dict(m, metas.get(r.movie_id)),
                })
        return out

    @staticmethod
    def delete_history_item(db: Session, user_id: int, history_id: int) -> Dict[str, Any]:
        db.query(UserHistory).filter(
            UserHistory.user_id == user_id, UserHistory.id == history_id
        ).delete()
        db.commit()
        return {"deleted": True}

    @staticmethod
    def clear_history(db: Session, user_id: int) -> Dict[str, Any]:
        db.query(UserHistory).filter(UserHistory.user_id == user_id).delete()
        db.commit()
        return {"cleared": True}

    # Profile & Preferences
    @classmethod
    def get_profile(cls, db: Session, user: User) -> Dict[str, Any]:
        favs = cls.get_favorites(db, user.id)
        wl = cls.get_watchlist(db, user.id)
        ratings = cls.get_ratings(db, user.id)
        pref = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()

        genre_counter: Counter[str] = Counter()
        for item in favs + [r for r in ratings if r.get("user_rating", 0) >= 4]:
            for g in item.get("genres", []):
                genre_counter[g] += 1

        return {
            "user": user.to_dict(),
            "stats": {
                "favorites_count": len(favs),
                "watchlist_count": len(wl),
                "ratings_count": len(ratings),
            },
            "favorite_genres": [g for g, _ in genre_counter.most_common(6)],
            "preferences": pref.get_preferences() if pref else {},
        }

    @staticmethod
    def update_preferences(db: Session, user: User, payload: Dict[str, Any]) -> Dict[str, Any]:
        if "name" in payload and payload["name"]:
            user.name = str(payload["name"]).strip()
        if "avatar" in payload:
            user.avatar = payload["avatar"]
        if payload.get("current_password") and payload.get("new_password"):
            if not AuthService.verify_password(payload["current_password"], user.password_hash):
                raise ValueError("Current password is incorrect.")
            if len(payload["new_password"]) < 6:
                raise ValueError("New password must be at least 6 characters long.")
            user.password_hash = AuthService.hash_password(payload["new_password"])

        pref = db.query(UserPreference).filter(UserPreference.user_id == user.id).first()
        current_prefs = pref.get_preferences() if pref else {}
        for k in ("theme", "language", "include_history_in_recs", "preferred_genres"):
            if k in payload:
                current_prefs[k] = payload[k]

        if not pref:
            pref = UserPreference(user_id=user.id, preferences_json=json.dumps(current_prefs))
            db.add(pref)
        else:
            pref.preferences_json = json.dumps(current_prefs)

        db.commit()
        db.refresh(user)
        return {"user": user.to_dict(), "preferences": current_prefs}
