from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from config.database import Base
from app.Models.Movie import movie_genres


class Genre(Base):
    __tablename__ = "genres"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), unique=True, nullable=False, index=True)

    movies = relationship("Movie", secondary=movie_genres, back_populates="genres")

    def to_dict(self) -> dict:
        return {"id": self.id, "name": self.name}
