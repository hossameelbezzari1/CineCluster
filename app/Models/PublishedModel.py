from datetime import datetime, timezone
from sqlalchemy import Column, Integer, Boolean, DateTime, ForeignKey
from config.database import Base


class PublishedModel(Base):
    __tablename__ = "published_models"

    id = Column(Integer, primary_key=True, index=True)
    training_run_id = Column(
        Integer,
        ForeignKey("training_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    published_by = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    published_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_active = Column(Boolean, nullable=False, default=True, index=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "training_run_id": self.training_run_id,
            "published_by": self.published_by,
            "published_at": self.published_at.isoformat() if self.published_at else None,
            "is_active": bool(self.is_active),
        }
