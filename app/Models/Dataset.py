from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, DateTime
from config.database import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    source = Column(String(120), nullable=False, default="MovieLens")
    movies_count = Column(Integer, nullable=False, default=0)
    ratings_count = Column(Integer, nullable=False, default=0)
    tags_count = Column(Integer, nullable=False, default=0)
    status = Column(String(40), nullable=False, default="ready")
    file_path = Column(String(500), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "source": self.source,
            "movies_count": self.movies_count,
            "ratings_count": self.ratings_count,
            "tags_count": self.tags_count,
            "status": self.status,
            "file_path": self.file_path,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
