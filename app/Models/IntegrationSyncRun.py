from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Text, DateTime
from config.database import Base


class IntegrationSyncRun(Base):
    __tablename__ = "integration_sync_runs"

    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String(50), nullable=False, default="tmdb", index=True)
    status = Column(String(40), nullable=False, default="running")
    total_items = Column(Integer, nullable=False, default=0)
    processed_items = Column(Integer, nullable=False, default=0)
    failed_items = Column(Integer, nullable=False, default=0)
    error_log = Column(Text, nullable=True)
    started_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime, nullable=True)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "provider": self.provider,
            "status": self.status,
            "total_items": self.total_items,
            "processed_items": self.processed_items,
            "failed_items": self.failed_items,
            "error_log": self.error_log,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }
