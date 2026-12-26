import json
from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from config.database import Base
from config.tmdb import build_image_url


class MovieMetadata(Base):
    __tablename__ = "movie_metadata"

    id = Column(Integer, primary_key=True, index=True)
    movie_id = Column(
        Integer,
        ForeignKey("movies.movie_id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    imdb_id = Column(String(32), nullable=True)
    tmdb_id = Column(String(32), nullable=True, index=True)
    original_title = Column(String(300), nullable=True)
    overview = Column(Text, nullable=True)
    poster_path = Column(String(500), nullable=True)
    backdrop_path = Column(String(500), nullable=True)
    runtime = Column(Integer, nullable=True)
    runtime_source = Column(String(40), nullable=False, default="synthetic")
    release_date = Column(String(30), nullable=True)
    original_language = Column(String(16), nullable=True)
    trailer_key = Column(String(64), nullable=True)
    metadata_json = Column(Text, nullable=True)
    synced_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self) -> dict:
        extra = {}
        if self.metadata_json:
            try:
                extra = json.loads(self.metadata_json)
            except Exception:
                extra = {}
        return {
            "id": self.id,
            "movie_id": self.movie_id,
            "imdb_id": self.imdb_id,
            "tmdb_id": self.tmdb_id,
            "original_title": self.original_title,
            "overview": self.overview,
            "poster_path": self.poster_path,
            "poster_url": build_image_url(self.poster_path, "w500"),
            "backdrop_path": self.backdrop_path,
            "backdrop_url": build_image_url(self.backdrop_path, "w1280"),
            "runtime": self.runtime,
            "runtime_source": self.runtime_source,
            "release_date": self.release_date,
            "original_language": self.original_language,
            "trailer_key": self.trailer_key,
            "cast": extra.get("cast", []),
            "director": extra.get("director"),
            "tmdb_vote_average": extra.get("vote_average"),
            "tmdb_vote_count": extra.get("vote_count"),
            "synced_at": self.synced_at.isoformat() if self.synced_at else None,
        }
