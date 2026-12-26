from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from config.database import get_db
from app.Models.User import User
from app.Http.Middleware.auth import get_current_user
from app.Services.UserActivityService import UserActivityService
from app.Services.PersonalizedRecommendationService import PersonalizedRecommendationService

router = APIRouter(prefix="/api/user", tags=["User"])


class RatingBody(BaseModel):
    rating: float


@router.get("/profile")
def profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.get_profile(db, user)


@router.get("/watchlist")
def get_watchlist(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"items": UserActivityService.get_watchlist(db, user.id)}


@router.post("/watchlist/{movie_id}")
def add_watchlist(movie_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return UserActivityService.add_watchlist(db, user.id, movie_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.delete("/watchlist/{movie_id}")
def remove_watchlist(movie_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.remove_watchlist(db, user.id, movie_id)


@router.get("/favorites")
def get_favorites(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"items": UserActivityService.get_favorites(db, user.id)}


@router.post("/favorites/{movie_id}")
def add_favorite(movie_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    try:
        return UserActivityService.add_favorite(db, user.id, movie_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))


@router.delete("/favorites/{movie_id}")
def remove_favorite(movie_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.remove_favorite(db, user.id, movie_id)


@router.get("/ratings")
def get_ratings(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"items": UserActivityService.get_ratings(db, user.id)}


@router.put("/ratings/{movie_id}")
def upsert_rating(
    movie_id: int,
    body: RatingBody,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return UserActivityService.upsert_rating(db, user.id, movie_id, body.rating)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.delete("/ratings/{movie_id}")
def delete_rating(movie_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.delete_rating(db, user.id, movie_id)


@router.get("/history")
def get_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"items": UserActivityService.get_history(db, user.id)}


@router.delete("/history/{history_id}")
def delete_history_item(history_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.delete_history_item(db, user.id, history_id)


@router.delete("/history")
def clear_history(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.clear_history(db, user.id)


@router.get("/recommendations")
def user_recommendations(
    top_k: int = 12,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return PersonalizedRecommendationService.for_user(db, user.id, top_k=top_k)


@router.get("/preferences")
def get_preferences(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserActivityService.get_profile(db, user)


@router.put("/preferences")
def update_preferences(
    payload: Dict[str, Any],
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return UserActivityService.update_preferences(db, user, payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
