from typing import Optional
from fastapi import Depends, HTTPException, Query
from sqlalchemy.orm import Session

from config.database import get_db
from app.Services.MovieService import MovieService


class MovieController:
    @staticmethod
    def index(
        search: Optional[str] = Query(default=None),
        genre: Optional[str] = Query(default=None),
        sort_by: str = Query(default="rating_count"),
        sort_dir: str = Query(default="desc"),
        page: int = Query(default=1, ge=1),
        per_page: int = Query(default=24, ge=1, le=100),
        db: Session = Depends(get_db),
    ):
        return MovieService.list_movies(
            db=db,
            search=search,
            genre=genre,
            sort_by=sort_by,
            sort_dir=sort_dir,
            page=page,
            per_page=per_page,
        )

    @staticmethod
    def show(movie_id: int, db: Session = Depends(get_db)):
        movie = MovieService.get_movie(db, movie_id)
        if not movie:
            raise HTTPException(status_code=404, detail=f"Movie {movie_id} not found")
        return movie
