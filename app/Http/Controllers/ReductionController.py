from typing import Optional
from fastapi import Depends, Query
from sqlalchemy.orm import Session

from config.database import get_db
from app.Services.ReductionService import ReductionService


class ReductionController:
    @staticmethod
    def index(
        n_components: int = Query(default=10, ge=2, le=25),
        perplexity: float = Query(default=30.0, ge=5.0, le=50.0),
        run_id: Optional[int] = Query(default=None),
        db: Session = Depends(get_db),
    ):
        return ReductionService.compute_reduction(
            db=db,
            n_components=n_components,
            perplexity=perplexity,
            run_id=run_id,
        )
