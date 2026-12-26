"""TMDB API client and batch metadata synchronization service."""
import json
import time
from datetime import datetime, timezone
from typing import Dict, Any, Optional

import httpx
from sqlalchemy.orm import Session

from config.tmdb import TMDB_CONFIG, is_tmdb_configured
from app.Models.Movie import Movie
from app.Models.MovieMetadata import MovieMetadata
from app.Models.IntegrationSyncRun import IntegrationSyncRun


class TMDBService:
    @staticmethod
    def get_status(db: Session) -> Dict[str, Any]:
        total_movies = db.query(Movie).count()
        with_tmdb_id = db.query(Movie).filter(Movie.tmdb_id.isnot(None), Movie.tmdb_id != "").count()
        synced_meta = db.query(MovieMetadata).all()
        with_poster = sum(1 for m in synced_meta if m.poster_path)
        with_backdrop = sum(1 for m in synced_meta if m.backdrop_path)
        with_real_runtime = sum(1 for m in synced_meta if m.runtime_source == "tmdb" and m.runtime)
        last_runs = (
            db.query(IntegrationSyncRun)
            .filter(IntegrationSyncRun.provider == "tmdb")
            .order_by(IntegrationSyncRun.started_at.desc())
            .limit(10)
            .all()
        )
        return {
            "configured": is_tmdb_configured(),
            "total_movies": total_movies,
            "movies_with_tmdb_id": with_tmdb_id,
            "synced_count": len(synced_meta),
            "with_poster": with_poster,
            "with_backdrop": with_backdrop,
            "with_real_runtime": with_real_runtime,
            "missing_posters": max(0, total_movies - with_poster),
            "missing_durations": max(0, total_movies - with_real_runtime),
            "coverage_pct": round((with_poster / total_movies) * 100, 1) if total_movies else 0.0,
            "last_sync": last_runs[0].to_dict() if last_runs else None,
            "sync_history": [r.to_dict() for r in last_runs],
        }

    @staticmethod
    def _fetch_movie_payload(client: httpx.Client, tmdb_id: str) -> Optional[dict]:
        url = f"{TMDB_CONFIG['base_url']}/movie/{tmdb_id}"
        params = {
            "api_key": TMDB_CONFIG["api_key"],
            "language": TMDB_CONFIG["language"],
            "append_to_response": "credits,videos",
        }
        for attempt in range(3):
            resp = client.get(url, params=params, timeout=TMDB_CONFIG["timeout"])
            if resp.status_code == 200:
                return resp.json()
            if resp.status_code == 429:
                time.sleep(1.0 * (attempt + 1))
                continue
            if resp.status_code == 404:
                return None
            time.sleep(0.4)
        return None

    @classmethod
    def sync_movies(cls, db: Session, limit: int = 50, only_missing: bool = True) -> Dict[str, Any]:
        if not is_tmdb_configured():
            return {
                "status": "not_configured",
                "message": "TMDB_API_KEY is not configured in .env. Application works normally with fallback visuals.",
            }

        query = db.query(Movie).filter(Movie.tmdb_id.isnot(None), Movie.tmdb_id != "")
        movies = query.order_by(Movie.rating_count.desc()).all()
        if only_missing:
            existing_ids = {
                m.movie_id
                for m in db.query(MovieMetadata.movie_id)
                .filter(MovieMetadata.poster_path.isnot(None))
                .all()
            }
            movies = [m for m in movies if m.movie_id not in existing_ids]
        movies = movies[: max(1, min(limit, 250))]

        sync_run = IntegrationSyncRun(
            provider="tmdb",
            status="running",
            total_items=len(movies),
            processed_items=0,
            failed_items=0,
            started_at=datetime.now(timezone.utc),
        )
        db.add(sync_run)
        db.commit()
        db.refresh(sync_run)

        errors = []
        with httpx.Client() as client:
            for movie in movies:
                try:
                    data = cls._fetch_movie_payload(client, str(movie.tmdb_id))
                    if not data:
                        sync_run.failed_items += 1
                        errors.append(f"movieId={movie.movie_id} (tmdb={movie.tmdb_id}): not found")
                        continue

                    credits = data.get("credits", {}) or {}
                    cast = [
                        {
                            "name": c.get("name"),
                            "character": c.get("character"),
                            "profile_path": c.get("profile_path"),
                        }
                        for c in (credits.get("cast") or [])[:8]
                    ]
                    crew = credits.get("crew") or []
                    director = next((c.get("name") for c in crew if c.get("job") == "Director"), None)

                    videos = (data.get("videos") or {}).get("results") or []
                    trailer = next(
                        (
                            v.get("key")
                            for v in videos
                            if v.get("site") == "YouTube" and v.get("type") in {"Trailer", "Teaser"}
                        ),
                        None,
                    )

                    meta = db.query(MovieMetadata).filter(MovieMetadata.movie_id == movie.movie_id).first()
                    if not meta:
                        meta = MovieMetadata(movie_id=movie.movie_id)
                        db.add(meta)

                    meta.imdb_id = movie.imdb_id or data.get("imdb_id")
                    meta.tmdb_id = str(movie.tmdb_id)
                    meta.original_title = data.get("original_title")
                    meta.overview = data.get("overview")
                    meta.poster_path = data.get("poster_path")
                    meta.backdrop_path = data.get("backdrop_path")
                    if data.get("runtime"):
                        meta.runtime = int(data["runtime"])
                        meta.runtime_source = "tmdb"
                        movie.duration_min = int(data["runtime"])
                    meta.release_date = data.get("release_date")
                    meta.original_language = data.get("original_language")
                    meta.trailer_key = trailer
                    meta.metadata_json = json.dumps(
                        {
                            "cast": cast,
                            "director": director,
                            "vote_average": data.get("vote_average"),
                            "vote_count": data.get("vote_count"),
                            "tagline": data.get("tagline"),
                        }
                    )
                    meta.synced_at = datetime.now(timezone.utc)
                    sync_run.processed_items += 1
                except Exception as exc:
                    sync_run.failed_items += 1
                    errors.append(f"movieId={movie.movie_id}: {exc}")

        sync_run.status = "completed" if sync_run.failed_items == 0 else "completed_with_errors"
        sync_run.error_log = "\n".join(errors[:30]) if errors else None
        sync_run.completed_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(sync_run)
        return sync_run.to_dict()
