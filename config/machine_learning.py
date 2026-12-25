import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

ML_CONFIG = {
    "random_state": int(os.getenv("ML_RANDOM_STATE", "42")),
    "default_n_clusters": int(os.getenv("ML_DEFAULT_N_CLUSTERS", "6")),
    "default_svd_components": int(os.getenv("ML_DEFAULT_SVD_COMPONENTS", "10")),
    "default_tsne_perplexity": int(os.getenv("ML_DEFAULT_TSNE_PERPLEXITY", "30")),
    "supported_algorithms": ["kmeans", "agglomerative", "dbscan"],
    "genre_weight": 1.5,
    "numeric_weight": 1.0,
    "default_dbscan_eps": 1.6,
    "default_dbscan_min_samples": 5,
    "default_linkage": "ward",
}
