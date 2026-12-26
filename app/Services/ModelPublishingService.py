"""Manages publishing, unpublishing, and restoring trained clustering models for the public platform."""
from datetime import datetime, timezone
from typing import Optional, Dict, Any, List
from sqlalchemy.orm import Session

from app.Models.TrainingRun import TrainingRun
from app.Models.PublishedModel import PublishedModel


class ModelPublishingService:
    @staticmethod
    def get_active_published(db: Session) -> Optional[PublishedModel]:
        return (
            db.query(PublishedModel)
            .filter(PublishedModel.is_active.is_(True))
            .order_by(PublishedModel.published_at.desc())
            .first()
        )

    @classmethod
    def get_published_run(cls, db: Session) -> Optional[TrainingRun]:
        pub = cls.get_active_published(db)
        if pub:
            run = db.query(TrainingRun).filter(TrainingRun.id == pub.training_run_id).first()
            if run:
                return run
        return None

    @classmethod
    def ensure_initial_published(cls, db: Session) -> None:
        if cls.get_active_published(db):
            return
        runs = db.query(TrainingRun).all()
        if not runs:
            return
        scored = [r for r in runs if r.silhouette_score is not None and r.n_clusters >= 2]
        best = max(scored, key=lambda r: r.silhouette_score) if scored else runs[0]
        db.add(
            PublishedModel(
                training_run_id=best.id,
                published_by=None,
                published_at=datetime.now(timezone.utc),
                is_active=True,
            )
        )
        db.commit()

    @classmethod
    def publish_run(cls, db: Session, run_id: int, user_id: Optional[int] = None) -> Dict[str, Any]:
        run = db.query(TrainingRun).filter(TrainingRun.id == run_id).first()
        if not run:
            raise ValueError("Training run not found.")

        db.query(PublishedModel).filter(PublishedModel.is_active.is_(True)).update({"is_active": False})
        pub = PublishedModel(
            training_run_id=run.id,
            published_by=user_id,
            published_at=datetime.now(timezone.utc),
            is_active=True,
        )
        db.add(pub)
        db.commit()
        db.refresh(pub)
        return {"published": pub.to_dict(), "run": run.to_dict()}

    @classmethod
    def unpublish(cls, db: Session) -> Dict[str, Any]:
        updated = (
            db.query(PublishedModel)
            .filter(PublishedModel.is_active.is_(True))
            .update({"is_active": False})
        )
        db.commit()
        return {"unpublished_count": updated}

    @classmethod
    def list_models_with_status(cls, db: Session) -> Dict[str, Any]:
        runs = db.query(TrainingRun).order_by(TrainingRun.created_at.desc()).all()
        active = cls.get_active_published(db)
        active_run_id = active.training_run_id if active else None
        history = (
            db.query(PublishedModel)
            .order_by(PublishedModel.published_at.desc())
            .limit(20)
            .all()
        )
        run_map = {r.id: r.name for r in runs}
        models: List[Dict[str, Any]] = []
        for r in runs:
            d = r.to_dict()
            d["is_published"] = r.id == active_run_id
            models.append(d)

        return {
            "active_run_id": active_run_id,
            "active_run": next((m for m in models if m["is_published"]), None),
            "models": models,
            "publish_history": [
                {**h.to_dict(), "run_name": run_map.get(h.training_run_id, f"Run #{h.training_run_id}")}
                for h in history
            ],
        }
