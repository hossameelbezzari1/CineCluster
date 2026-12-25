from sqlalchemy import Column, Integer, String, Float, ForeignKey, Table
from sqlalchemy.orm import relationship
from config.database import Base

movie_genres = Table(
    "movie_genres",
    Base.metadata,
    Column("movie_id", Integer, ForeignKey("movies.id", ondelete="CASCADE"), primary_key=True),
    Column("genre_id", Integer, ForeignKey("genres.id", ondelete="CASCADE"), primary_key=True),
)


class Movie(Base):
    __tablename__ = "movies"

    id = Column(Integer, primary_key=True, index=True)
    movie_id = Column(Integer, unique=True, index=True, nullable=False)
    title = Column(String(300), nullable=False, index=True)
    clean_title = Column(String(300), nullable=False)
    release_year = Column(Integer, nullable=True, index=True)
    genres_raw = Column(String(300), nullable=False, default="")
    avg_rating = Column(Float, nullable=False, default=0.0)
    rating_count = Column(Integer, nullable=False, default=0)
    rating_std = Column(Float, nullable=False, default=0.0)
    duration_min = Column(Integer, nullable=False, default=110)
    tag_count = Column(Integer, nullable=False, default=0)
    imdb_id = Column(String(32), nullable=True)
    tmdb_id = Column(String(32), nullable=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id", ondelete="SET NULL"), nullable=True)

    genres = relationship("Genre", secondary=movie_genres, back_populates="movies")
    ratings = relationship("Rating", back_populates="movie", cascade="all, delete-orphan")
    tags = relationship("Tag", back_populates="movie", cascade="all, delete-orphan")
    cluster_assignments = relationship("MovieCluster", back_populates="movie", cascade="all, delete-orphan")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "movie_id": self.movie_id,
            "title": self.title,
            "clean_title": self.clean_title,
            "release_year": self.release_year,
            "genres": [g.name for g in self.genres] if self.genres else [g for g in self.genres_raw.split("|") if g and g != "(no genres listed)"],
            "genres_raw": self.genres_raw,
            "avg_rating": round(float(self.avg_rating or 0.0), 3),
            "rating_count": int(self.rating_count or 0),
            "rating_std": round(float(self.rating_std or 0.0), 3),
            "duration_min": int(self.duration_min or 110),
            "tag_count": int(self.tag_count or 0),
            "imdb_id": self.imdb_id,
            "tmdb_id": self.tmdb_id,
        }
