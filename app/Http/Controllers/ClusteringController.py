from fastapi import Depends, HTTPException
from sqlalchemy.orm import Session

from config.database import get_db
from app.Http.Requests.TrainModelRequest import TrainModelRequest
from app.Services.ClusteringService import ClusteringService


class ClusteringController:
    @staticmethod
    def index(db: Session = Depends(get_db)):
        return {"runs": ClusteringService.list_runs(db)}

    @staticmethod
    def store(payload: TrainModelRequest, db: Session = Depends(get_db)):
        try:
            return ClusteringService.train(
                db=db,
                algorithm=payload.algorithm,
                n_clusters=payload.n_clusters,
                svd_components=payload.svd_components,
                tsne_perplexity=payload.tsne_perplexity,
                linkage=payload.linkage,
                eps=payload.eps,
                min_samples=payload.min_samples,
                genre_weight=payload.genre_weight,
                name=payload.name,
            )
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    @staticmethod
    def show(run_id: int, db: Session = Depends(get_db)):
        details = ClusteringService.get_run_details(db, run_id)
        if not details:
            raise HTTPException(status_code=404, detail=f"Training run {run_id} not found")
        return details

    @staticmethod
    def destroy(run_id: int, db: Session = Depends(get_db)):
        deleted = ClusteringService.delete_run(db, run_id)
        if not deleted:
            raise HTTPException(status_code=404, detail=f"Training run {run_id} not found")
        return {"deleted": True, "run_id": run_id}
