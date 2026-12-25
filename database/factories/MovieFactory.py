"""Factory helpers for generating sample Movie records in tests and seeders."""
from typing import Dict, Any


def make_movie_dict(
    movie_id: int = 1,
    title: str = "Sample Movie (2020)",
    genres: str = "Action|Sci-Fi",
    release_year: int = 2020,
    avg_rating: float = 4.1,
    rating_count: int = 120,
    duration_min: int = 125,
) -> Dict[str, Any]:
    return {
        "movie_id": movie_id,
        "title": title,
        "genres": genres,
        "release_year": release_year,
        "avg_rating": avg_rating,
        "rating_count": rating_count,
        "duration_min": duration_min,
    }
