from fastapi import Depends
from sqlalchemy.orm import Session

from config.database import get_db
from app.Services.EvaluationService import EvaluationService


class EvaluationController:
    @staticmethod
    def index(db: Session = Depends(get_db)):
        return EvaluationService.get_evaluation_summary(db)
