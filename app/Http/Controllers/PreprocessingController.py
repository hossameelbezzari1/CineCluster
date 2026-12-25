from fastapi import Depends, Query
from sqlalchemy.orm import Session

from config.database import get_db
from app.Services.PreprocessingService import PreprocessingService


class PreprocessingController:
    @staticmethod
    def index(
        genre_weight: float = Query(default=1.5, ge=0.2, le=5.0),
        numeric_weight: float = Query(default=1.0, ge=0.2, le=5.0),
        db: Session = Depends(get_db),
    ):
        return PreprocessingService.run_and_summarize(
            db=db,
            genre_weight=genre_weight,
            numeric_weight=numeric_weight,
        )
