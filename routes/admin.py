from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlalchemy.orm import Session

from config.database import get_db
from config.machine_learning import ML_CONFIG
from app.Models.User import User
from app.Models.Movie import Movie
from app.Models.MovieMetadata import MovieMetadata
from app.Http.Middleware.auth import require_admin
from app.Http.Controllers.DashboardController import DashboardController
from app.Http.Controllers.MovieController import MovieController
from app.Http.Controllers.DatasetController import DatasetController
from app.Http.Controllers.PreprocessingController import PreprocessingController
from app.Http.Controllers.ReductionController import ReductionController
from app.Http.Controllers.ClusteringController import ClusteringController
from app.Http.Controllers.EvaluationController import EvaluationController
from app.Http.Controllers.RecommendationController import RecommendationController
from app.Http.Requests.ImportDatasetRequest import ImportDatasetRequest
from app.Http.Requests.TrainModelRequest import TrainModelRequest
from app.Services.ModelPublishingService import ModelPublishingService
from app.Services.TMDBService import TMDBService

router = APIRouter(prefix="/api/admin", tags=["Admin"], dependencies=[Depends(require_admin)])


class MovieUpdateBody(BaseModel):
    title: Optional[str] = None
    clean_title: Optional[str] = None
    release_year: Optional[int] = None
    genres_raw: Optional[str] = None
    duration_min: Optional[int] = None
    overview: Optional[str] = None
    poster_path: Optional[str] = None
    backdrop_path: Optional[str] = None
    trailer_key: Optional[str] = None


class UserUpdateBody(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class TMDBSyncBody(BaseModel):
    limit: int = 40
    only_missing: bool = True


@router.get("/dashboard")
def admin_dashboard(db: Session = Depends(get_db)):
    data = DashboardController.index(db)
    pub = ModelPublishingService.get_published_run(db)
    tmdb = TMDBService.get_status(db)
    data["published_model"] = pub.to_dict() if pub else None
    data["tmdb_coverage"] = tmdb
    data["users_count"] = db.query(User).count()
    return data


@router.get("/movies")
def admin_movies(
    search: Optional[str] = None,
    genre: Optional[str] = None,
    sort_by: str = "rating_count",
    sort_dir: str = "desc",
    page: int = 1,
    per_page: int = 24,
    db: Session = Depends(get_db),
):
    return MovieController.index(search, genre, sort_by, sort_dir, page, per_page, db)


@router.get("/movies/{movie_id}")
def admin_movie_show(movie_id: int, db: Session = Depends(get_db)):
    data = MovieController.show(movie_id, db)
    meta = db.query(MovieMetadata).filter(MovieMetadata.movie_id == movie_id).first()
    data["metadata"] = meta.to_dict() if meta else None
    return data


@router.put("/movies/{movie_id}")
def admin_movie_update(movie_id: int, body: MovieUpdateBody, db: Session = Depends(get_db)):
    movie = db.query(Movie).filter(Movie.movie_id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found.")
    if body.title is not None:
        movie.title = body.title
    if body.clean_title is not None:
        movie.clean_title = body.clean_title
    if body.release_year is not None:
        movie.release_year = body.release_year
    if body.genres_raw is not None:
        movie.genres_raw = body.genres_raw
    if body.duration_min is not None:
        movie.duration_min = body.duration_min

    if any(v is not None for v in (body.overview, body.poster_path, body.backdrop_path, body.trailer_key)):
        meta = db.query(MovieMetadata).filter(MovieMetadata.movie_id == movie_id).first()
        if not meta:
            meta = MovieMetadata(movie_id=movie_id)
            db.add(meta)
        if body.overview is not None:
            meta.overview = body.overview
        if body.poster_path is not None:
            meta.poster_path = body.poster_path
        if body.backdrop_path is not None:
            meta.backdrop_path = body.backdrop_path
        if body.trailer_key is not None:
            meta.trailer_key = body.trailer_key

    db.commit()
    db.refresh(movie)
    return movie.to_dict()


@router.delete("/movies/{movie_id}")
def admin_movie_delete(movie_id: int, db: Session = Depends(get_db)):
    movie = db.query(Movie).filter(Movie.movie_id == movie_id).first()
    if not movie:
        raise HTTPException(status_code=404, detail="Movie not found.")
    db.delete(movie)
    db.commit()
    return {"deleted": True, "movie_id": movie_id}


@router.get("/datasets")
def admin_datasets(db: Session = Depends(get_db)):
    return DatasetController.index(db)


@router.post("/datasets/import")
def admin_datasets_import(payload: ImportDatasetRequest, db: Session = Depends(get_db)):
    return DatasetController.store(payload, db)


@router.post("/datasets/upload")
async def admin_datasets_upload(
    name: str = Form("Uploaded MovieLens Dataset"),
    source: str = Form("Upload"),
    movies_file: UploadFile = File(...),
    ratings_file: Optional[UploadFile] = File(None),
    tags_file: Optional[UploadFile] = File(None),
    links_file: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
):
    return await DatasetController.upload(name, source, movies_file, ratings_file, tags_file, links_file, db)


@router.get("/preprocessing")
def admin_preprocessing(genre_weight: float = 1.5, numeric_weight: float = 1.0, db: Session = Depends(get_db)):
    return PreprocessingController.index(genre_weight, numeric_weight, db)


@router.get("/reduction")
def admin_reduction(n_components: int = 10, perplexity: float = 30.0, db: Session = Depends(get_db)):
    return ReductionController.index(n_components, perplexity, db)


@router.get("/clustering")
def admin_clustering(db: Session = Depends(get_db)):
    return ClusteringController.index(db)


@router.post("/clustering/train")
def admin_clustering_train(payload: TrainModelRequest, db: Session = Depends(get_db)):
    return ClusteringController.store(payload, db)


@router.get("/clustering/{run_id}")
def admin_clustering_show(run_id: int, db: Session = Depends(get_db)):
    return ClusteringController.show(run_id, db)


@router.delete("/clustering/{run_id}")
def admin_clustering_delete(run_id: int, db: Session = Depends(get_db)):
    return ClusteringController.destroy(run_id, db)


@router.get("/evaluation")
def admin_evaluation(db: Session = Depends(get_db)):
    return EvaluationController.index(db)


@router.get("/recommendations")
def admin_recommendations(
    title: Optional[str] = None,
    movie_id: Optional[int] = None,
    top_k: int = 8,
    db: Session = Depends(get_db),
):
    return RecommendationController.index(title, movie_id, top_k, db)


# Model publishing
@router.get("/models")
def admin_models(db: Session = Depends(get_db)):
    return ModelPublishingService.list_models_with_status(db)


@router.post("/models/{run_id}/publish")
def admin_models_publish(run_id: int, admin: User = Depends(require_admin), db: Session = Depends(get_db)):
    try:
        return ModelPublishingService.publish_run(db, run_id, user_id=admin.id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.post("/models/unpublish")
def admin_models_unpublish(db: Session = Depends(get_db)):
    return ModelPublishingService.unpublish(db)


# TMDB integration
@router.get("/integrations/tmdb/status")
def admin_tmdb_status(db: Session = Depends(get_db)):
    return TMDBService.get_status(db)


@router.post("/integrations/tmdb/sync")
def admin_tmdb_sync(body: TMDBSyncBody, db: Session = Depends(get_db)):
    return TMDBService.sync_movies(db, limit=body.limit, only_missing=body.only_missing)


# Users management
@router.get("/users")
def admin_users(search: Optional[str] = None, db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.created_at.desc()).all()
    if search and search.strip():
        q = search.strip().lower()
        users = [u for u in users if q in u.name.lower() or q in u.email.lower()]
    return {"users": [u.to_dict() for u in users]}


@router.put("/users/{user_id}")
def admin_user_update(user_id: int, body: UserUpdateBody, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if body.name is not None:
        user.name = body.name.strip()
    if body.role in {"user", "admin"}:
        user.role = body.role
    if body.is_active is not None:
        user.is_active = body.is_active
    db.commit()
    db.refresh(user)
    return {"user": user.to_dict()}


@router.get("/settings")
def admin_settings(db: Session = Depends(get_db)):
    return {
        "ml_defaults": ML_CONFIG,
        "tmdb_configured": TMDBService.get_status(db)["configured"],
        "active_published_model": (
            ModelPublishingService.get_published_run(db).to_dict()
            if ModelPublishingService.get_published_run(db)
            else None
        ),
    }
