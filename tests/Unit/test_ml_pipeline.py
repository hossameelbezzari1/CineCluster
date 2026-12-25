import pandas as pd
import numpy as np

from app.MachineLearning.Preprocessing.Cleaner import MovieDataCleaner
from app.MachineLearning.Preprocessing.Encoder import GenreEncoder
from app.MachineLearning.Preprocessing.Scaler import FeatureScaler
from app.MachineLearning.Reduction.SVD import SVDReducer
from app.MachineLearning.Reduction.TSNE import TSNEReducer
from app.MachineLearning.Algorithms.KMeans import KMeansClusterer
from app.MachineLearning.Algorithms.Agglomerative import AgglomerativeClusterer
from app.MachineLearning.Algorithms.DBSCAN import DBSCANClusterer
from app.MachineLearning.Metrics.Silhouette import SilhouetteEvaluator


def _sample_dataframes():
    movies = pd.DataFrame([
        {"movieId": 1, "title": "The Matrix (1999)", "genres": "Action|Sci-Fi|Thriller"},
        {"movieId": 2, "title": "Inception (2010)", "genres": "Action|Sci-Fi|Thriller"},
        {"movieId": 3, "title": "Blade Runner (1982)", "genres": "Action|Sci-Fi"},
        {"movieId": 4, "title": "Toy Story (1995)", "genres": "Animation|Children|Comedy"},
        {"movieId": 5, "title": "Finding Nemo (2003)", "genres": "Animation|Children|Comedy"},
        {"movieId": 6, "title": "Shrek (2001)", "genres": "Animation|Children|Comedy"},
        {"movieId": 7, "title": "The Shining (1980)", "genres": "Horror|Thriller"},
        {"movieId": 8, "title": "The Exorcist (1973)", "genres": "Horror"},
        {"movieId": 9, "title": "Get Out (2017)", "genres": "Horror|Thriller"},
        {"movieId": 10, "title": "The Godfather (1972)", "genres": "Crime|Drama"},
        {"movieId": 11, "title": "Goodfellas (1990)", "genres": "Crime|Drama"},
        {"movieId": 12, "title": "Pulp Fiction (1994)", "genres": "Crime|Drama"},
    ])
    ratings = pd.DataFrame([
        {"userId": u, "movieId": m, "rating": 4.0 + (m % 2) * 0.5, "timestamp": 1500000000}
        for m in range(1, 13)
        for u in range(1, 8)
    ])
    return movies, ratings


def test_cleaner_encoder_scaler_pipeline():
    movies, ratings = _sample_dataframes()
    cleaner = MovieDataCleaner()
    df = cleaner.clean(movies, ratings)

    assert len(df) == 12
    assert df.loc[0, "release_year"] == 1999
    assert df.loc[0, "clean_title"] == "The Matrix"
    assert (df["duration_min"] >= 75).all()

    encoder = GenreEncoder()
    genre_df, classes = encoder.fit_transform(df["genres"])
    assert "Sci-Fi" in classes
    assert "Animation" in classes
    assert genre_df.shape[0] == 12

    scaler = FeatureScaler()
    X, feature_names = scaler.fit_transform(df, genre_df)
    assert X.shape[0] == 12
    assert X.shape[1] == len(feature_names)
    assert not np.isnan(X).any()


def test_reduction_and_clustering_algorithms():
    movies, ratings = _sample_dataframes()
    df = MovieDataCleaner().clean(movies, ratings)
    genre_df, _ = GenreEncoder().fit_transform(df["genres"])
    X, _ = FeatureScaler().fit_transform(df, genre_df)

    svd_res = SVDReducer(n_components=5, random_state=42).fit_transform(X)
    assert svd_res["coords_2d"].shape == (12, 2)
    assert svd_res["total_explained_variance"] > 0

    tsne_res = TSNEReducer(perplexity=3, max_iter=250, random_state=42).fit_transform(svd_res["matrix"])
    assert tsne_res["coords_2d"].shape == (12, 2)

    km = KMeansClusterer(n_clusters=3, random_state=42).fit_predict(svd_res["matrix"])
    assert km["n_clusters"] == 3
    eval_km = SilhouetteEvaluator.evaluate(svd_res["matrix"], km["labels"])
    assert eval_km["silhouette_score"] is not None

    agg = AgglomerativeClusterer(n_clusters=3, linkage="ward").fit_predict(svd_res["matrix"])
    assert agg["n_clusters"] == 3

    db = DBSCANClusterer(eps=2.5, min_samples=2).fit_predict(svd_res["matrix"])
    assert len(db["labels"]) == 12

    profiles = SilhouetteEvaluator.qualitative_profiles(df, km["labels"], top_examples=3)
    assert len(profiles) == 3
    assert all(len(p["examples"]) > 0 for p in profiles)
