"""CLI management utility (seed, train, reset, serve) inspired by artisan/manage.py."""
import sys
import uvicorn

from config.app import app_config
from config.database import Base, engine, SessionLocal
import app.Models  # noqa: F401
from app.Services.DatasetService import DatasetService
from app.Services.ClusteringService import ClusteringService
from database.seeders.MovieLensSeeder import seed_movielens_csvs


def main():
    if len(sys.argv) < 2:
        print("Usage: python manage.py [seed|train|serve|reset]")
        return

    cmd = sys.argv[1].lower()
    Base.metadata.create_all(bind=engine)

    if cmd == "seed":
        res = seed_movielens_csvs(app_config.DATASETS_DIR, force=True)
        print("CSVs seeded:", res)
        db = SessionLocal()
        try:
            ds = DatasetService.import_from_directory(db, app_config.DATASETS_DIR, name="MovieLens Curated Catalog")
            print("Imported into SQLite:", ds)
        finally:
            db.close()
    elif cmd == "train":
        db = SessionLocal()
        try:
            DatasetService.ensure_initial_dataset(db)
            for algo, kwargs in [
                ("kmeans", {"n_clusters": 6, "name": "K-Means (k=6)"}),
                ("agglomerative", {"n_clusters": 6, "linkage": "ward", "name": "Agglomerative Ward (k=6)"}),
                ("dbscan", {"eps": 1.75, "min_samples": 4, "name": "DBSCAN (eps=1.75)"}),
            ]:
                out = ClusteringService.train(db, algorithm=algo, **kwargs)
                print(f"Trained {algo}: silhouette={out['run']['silhouette_score']}, clusters={out['run']['n_clusters']}")
        finally:
            db.close()
    elif cmd == "reset":
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
        print("Database reset complete.")
    elif cmd == "serve":
        uvicorn.run("main:app", host=app_config.APP_HOST, port=app_config.APP_PORT, reload=True)
    else:
        print(f"Unknown command: {cmd}")


if __name__ == "__main__":
    main()
