from typing import Optional
from fastapi import Depends, Query
from sqlalchemy.orm import Session

from config.database import get_db
from app.Services.RecommendationService import RecommendationService


class RecommendationController:
    @staticmethod
    def index(
        title: Optional[str] = Query(default=None),
        movie_id: Optional[int] = Query(default=None),
        top_k: int = Query(default=8, ge=1, le=25),
        db: Session = Depends(get_db),
    ):
        return RecommendationService.suggest_neighbors(
            db=db,
            query=title,
            movie_id=movie_id,
            top_k=top_k,
        )
