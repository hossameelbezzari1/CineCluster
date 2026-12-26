from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from config.database import get_db
from app.Models.Genre import Genre
from app.Models.User import User
from app.Http.Middleware.auth import get_current_user_optional
from app.Services.DiscoverService import DiscoverService
from app.Services.CollectionService import CollectionService
from app.Services.RecommendationService import RecommendationService

router = APIRouter(prefix="/api/discover", tags=["Discover"])


@router.get("/home")
def discover_home(
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    return DiscoverService.get_home(db, user_id=user.id if user else None)


@router.get("/movies")
def discover_movies(
    search: Optional[str] = None,
    genre: Optional[List[str]] = Query(default=None),
    genres: Optional[str] = None,
    year_min: Optional[int] = None,
    year_max: Optional[int] = None,
    rating_min: Optional[float] = None,
    rating_max: Optional[float] = None,
    duration_min: Optional[int] = None,
    duration_max: Optional[int] = None,
    min_popularity: Optional[int] = None,
    cluster_id: Optional[int] = None,
    sort_by: str = "rating_count",
    sort_dir: str = "desc",
    page: int = 1,
    per_page: int = 24,
    db: Session = Depends(get_db),
):
    genre_list: List[str] = []
    if genre:
        genre_list.extend(genre)
    if genres:
        genre_list.extend([g.strip() for g in genres.split(",") if g.strip()])
    return DiscoverService.browse_movies(
        db=db,
        search=search,
        genres=genre_list or None,
        year_min=year_min,
        year_max=year_max,
        rating_min=rating_min,
        rating_max=rating_max,
        duration_min=duration_min,
        duration_max=duration_max,
        min_popularity=min_popularity,
        cluster_id=cluster_id,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        per_page=per_page,
    )


@router.get("/movies/{movie_id}")
def discover_movie_show(
    movie_id: int,
    db: Session = Depends(get_db),
    user: Optional[User] = Depends(get_current_user_optional),
):
    data = DiscoverService.get_movie_detail(db, movie_id, user_id=user.id if user else None)
    if not data:
        raise HTTPException(status_code=404, detail="Movie not found.")
    return data


@router.get("/search")
def discover_search(
    q: str = "",
    limit: int = 24,
    db: Session = Depends(get_db),
):
    return DiscoverService.search(db, q, limit=limit)


@router.get("/collections")
def discover_collections(db: Session = Depends(get_db)):
    return CollectionService.list_collections(db)


@router.get("/collections/{cluster_id}")
def discover_collection_show(
    cluster_id: int,
    search: Optional[str] = None,
    sort_by: str = "rating_count",
    sort_dir: str = "desc",
    db: Session = Depends(get_db),
):
    data = CollectionService.get_collection_detail(
        db, cluster_id=cluster_id, search=search, sort_by=sort_by, sort_dir=sort_dir
    )
    if not data:
        raise HTTPException(status_code=404, detail="Collection not found.")
    return data


@router.get("/recommendations")
def discover_recommendations(
    title: Optional[str] = None,
    movie_id: Optional[int] = None,
    top_k: int = 8,
    db: Session = Depends(get_db),
):
    return RecommendationService.suggest_neighbors(db, query=title, movie_id=movie_id, top_k=top_k)


@router.get("/genres")
def discover_genres(db: Session = Depends(get_db)):
    return {"genres": [g.name for g in db.query(Genre).order_by(Genre.name.asc()).all()]}
