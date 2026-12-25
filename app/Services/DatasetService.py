from pathlib import Path
from typing import Optional, Dict, Any, List
import pandas as pd
from sqlalchemy.orm import Session

from config.app import app_config
from app.Models.Dataset import Dataset
from app.Models.Movie import Movie
from app.Models.Genre import Genre
from app.Models.Rating import Rating
from app.Models.Tag import Tag
from app.MachineLearning.Preprocessing.Cleaner import MovieDataCleaner
from database.seeders.MovieLensSeeder import seed_movielens_csvs


class DatasetService:
    """Manages MovieLens dataset listing, CSV ingestion, and database synchronization."""

    @staticmethod
    def list_datasets(db: Session) -> List[Dict[str, Any]]:
        rows = db.query(Dataset).order_by(Dataset.created_at.desc()).all()
        return [r.to_dict() for r in rows]

    @staticmethod
    def ensure_initial_dataset(db: Session) -> Dict[str, Any]:
        """Ensures storage CSVs exist and are imported into SQLite on first boot."""
        movie_count = db.query(Movie).count()
        if movie_count > 0:
            return {"initialized": False, "movies_count": movie_count}

        datasets_dir = app_config.DATASETS_DIR
        if not (datasets_dir / "movies.csv").exists():
            seed_movielens_csvs(datasets_dir, force=True)

        return DatasetService.import_from_directory(
            db=db,
            directory=datasets_dir,
            name="MovieLens Curated Catalog (ml-latest-small)",
            source="MovieLens (GroupLens)",
        )

    @staticmethod
    def import_from_directory(
        db: Session,
        directory: Path,
        name: str = "MovieLens Dataset",
        source: str = "MovieLens",
        max_movies: Optional[int] = None,
    ) -> Dict[str, Any]:
        movies_csv = directory / "movies.csv"
        ratings_csv = directory / "ratings.csv"
        tags_csv = directory / "tags.csv"
        links_csv = directory / "links.csv"

        if not movies_csv.exists():
            raise FileNotFoundError(f"movies.csv not found in {directory}")

        movies_df = pd.read_csv(movies_csv)
        if max_movies and len(movies_df) > max_movies:
            movies_df = movies_df.head(max_movies)

        valid_ids = set(movies_df["movieId"].astype(int).tolist())
        ratings_df = pd.read_csv(ratings_csv) if ratings_csv.exists() else None
        if ratings_df is not None:
            ratings_df = ratings_df[ratings_df["movieId"].isin(valid_ids)]

        tags_df = pd.read_csv(tags_csv) if tags_csv.exists() else None
        if tags_df is not None:
            tags_df = tags_df[tags_df["movieId"].isin(valid_ids)]

        links_df = pd.read_csv(links_csv) if links_csv.exists() else None

        cleaner = MovieDataCleaner()
        cleaned = cleaner.clean(movies_df, ratings_df, tags_df, links_df)

        # Clear previous catalog rows cleanly before re-importing
        db.query(Rating).delete()
        db.query(Tag).delete()
        db.query(Movie).delete()
        db.commit()

        dataset = Dataset(
            name=name,
            source=source,
            movies_count=int(len(cleaned)),
            ratings_count=int(len(ratings_df)) if ratings_df is not None else 0,
            tags_count=int(len(tags_df)) if tags_df is not None else 0,
            status="ready",
            file_path=str(movies_csv),
        )
        db.add(dataset)
        db.flush()

        # Upsert Genres
        existing_genres = {g.name: g for g in db.query(Genre).all()}
        all_genre_names = set()
        for g_str in cleaned["genres"]:
            for g in str(g_str).split("|"):
                if g and g != "(no genres listed)":
                    all_genre_names.add(g.strip())

        for g_name in sorted(all_genre_names):
            if g_name not in existing_genres:
                g_obj = Genre(name=g_name)
                db.add(g_obj)
                db.flush()
                existing_genres[g_name] = g_obj

        # Insert Movies
        for _, row in cleaned.iterrows():
            m_genres = [
                existing_genres[g.strip()]
                for g in str(row["genres"]).split("|")
                if g.strip() in existing_genres
            ]
            movie = Movie(
                movie_id=int(row["movieId"]),
                title=str(row["title"]),
                clean_title=str(row["clean_title"]),
                release_year=int(row["release_year"]) if pd.notna(row["release_year"]) else None,
                genres_raw=str(row["genres"]),
                avg_rating=float(row["avg_rating"]),
                rating_count=int(row["rating_count"]),
                rating_std=float(row["rating_std"]),
                duration_min=int(row["duration_min"]),
                tag_count=int(row["tag_count"]),
                imdb_id=str(row["imdbId"]) if pd.notna(row["imdbId"]) else None,
                tmdb_id=str(row["tmdbId"]) if pd.notna(row["tmdbId"]) else None,
                dataset_id=dataset.id,
                genres=m_genres,
            )
            db.add(movie)

        db.flush()

        # Bulk insert ratings (sample up to 25,000 rows in DB to keep SQLite snappy)
        if ratings_df is not None and not ratings_df.empty:
            r_sample = ratings_df.head(25000)
            db.bulk_insert_mappings(
                Rating,
                [
                    {
                        "user_id": int(r.userId),
                        "movie_id": int(r.movieId),
                        "rating": float(r.rating),
                        "timestamp": int(r.timestamp) if hasattr(r, "timestamp") and pd.notna(r.timestamp) else None,
                    }
                    for r in r_sample.itertuples(index=False)
                ],
            )

        if tags_df is not None and not tags_df.empty:
            t_sample = tags_df.head(5000)
            db.bulk_insert_mappings(
                Tag,
                [
                    {
                        "user_id": int(t.userId),
                        "movie_id": int(t.movieId),
                        "tag": str(t.tag)[:200],
                        "timestamp": int(t.timestamp) if hasattr(t, "timestamp") and pd.notna(t.timestamp) else None,
                    }
                    for t in t_sample.itertuples(index=False)
                ],
            )

        db.commit()
        db.refresh(dataset)
        return dataset.to_dict()
