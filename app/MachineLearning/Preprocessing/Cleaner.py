import re
from typing import Optional, Tuple
import numpy as np
import pandas as pd


# Deterministic genre-based runtime priors (in minutes) when MovieLens CSVs omit runtime
GENRE_DURATION_PRIORS = {
    "Animation": 96,
    "Children": 95,
    "Comedy": 103,
    "Horror": 102,
    "Documentary": 92,
    "Drama": 128,
    "War": 145,
    "Western": 140,
    "Sci-Fi": 126,
    "Action": 122,
    "Adventure": 128,
    "Fantasy": 130,
    "Crime": 126,
    "Thriller": 116,
    "Mystery": 118,
    "Romance": 114,
    "Musical": 112,
    "Film-Noir": 108,
}


class MovieDataCleaner:
    """Cleans and enriches raw MovieLens tables into a unified movie-level DataFrame."""

    YEAR_PATTERN = re.compile(r"\((\d{4})\)\s*$")

    @classmethod
    def extract_year_and_title(cls, title: str) -> Tuple[str, Optional[int]]:
        if not isinstance(title, str):
            return "", None
        match = cls.YEAR_PATTERN.search(title.strip())
        if match:
            year = int(match.group(1))
            clean = cls.YEAR_PATTERN.sub("", title).strip()
            return clean, year
        return title.strip(), None

    @staticmethod
    def estimate_duration(genres_raw: str, movie_id: int) -> int:
        genres = [g.strip() for g in str(genres_raw).split("|") if g and g != "(no genres listed)"]
        if not genres:
            return 110
        base = float(np.mean([GENRE_DURATION_PRIORS.get(g, 115) for g in genres]))
        jitter = ((int(movie_id) * 17) % 21) - 10  # deterministic -10..+10 min
        return int(max(75, min(210, round(base + jitter))))

    def clean(
        self,
        movies_df: pd.DataFrame,
        ratings_df: Optional[pd.DataFrame] = None,
        tags_df: Optional[pd.DataFrame] = None,
        links_df: Optional[pd.DataFrame] = None,
    ) -> pd.DataFrame:
        df = movies_df.copy()
        df = df.dropna(subset=["movieId", "title"]).drop_duplicates(subset=["movieId"])
        df["movieId"] = df["movieId"].astype(int)
        df["genres"] = df["genres"].fillna("(no genres listed)").astype(str)

        parsed = df["title"].apply(self.extract_year_and_title)
        df["clean_title"] = [p[0] for p in parsed]
        df["release_year"] = [p[1] for p in parsed]
        median_year = int(df["release_year"].dropna().median()) if df["release_year"].notna().any() else 2000
        df["release_year"] = df["release_year"].fillna(median_year).astype(int)

        if "duration_min" not in df.columns:
            df["duration_min"] = [
                self.estimate_duration(g, mid) for g, mid in zip(df["genres"], df["movieId"])
            ]

        if ratings_df is not None and not ratings_df.empty:
            r_agg = (
                ratings_df.groupby("movieId")["rating"]
                .agg(avg_rating="mean", rating_count="count", rating_std="std")
                .reset_index()
            )
            r_agg["rating_std"] = r_agg["rating_std"].fillna(0.0)
            df = df.merge(r_agg, on="movieId", how="left")
        else:
            df["avg_rating"] = 3.5
            df["rating_count"] = 0
            df["rating_std"] = 0.0

        df["avg_rating"] = df["avg_rating"].fillna(df["avg_rating"].median() if df["avg_rating"].notna().any() else 3.5)
        df["rating_count"] = df["rating_count"].fillna(0).astype(int)
        df["rating_std"] = df["rating_std"].fillna(0.0)
        df["log_popularity"] = np.log1p(df["rating_count"].astype(float))

        if tags_df is not None and not tags_df.empty:
            t_agg = tags_df.groupby("movieId")["tag"].count().rename("tag_count").reset_index()
            df = df.merge(t_agg, on="movieId", how="left")
            df["tag_count"] = df["tag_count"].fillna(0).astype(int)
        else:
            df["tag_count"] = 0

        if links_df is not None and not links_df.empty:
            l_clean = links_df[["movieId", "imdbId", "tmdbId"]].drop_duplicates(subset=["movieId"]).copy()
            l_clean["imdbId"] = l_clean["imdbId"].astype(str)
            l_clean["tmdbId"] = l_clean["tmdbId"].astype(str)
            df = df.merge(l_clean, on="movieId", how="left")
        else:
            df["imdbId"] = None
            df["tmdbId"] = None

        return df.reset_index(drop=True)
