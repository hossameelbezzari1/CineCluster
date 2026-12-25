from typing import Optional
from fastapi import Depends, UploadFile, File, Form, HTTPException
from sqlalchemy.orm import Session

from config.app import app_config
from config.database import get_db
from app.Http.Requests.ImportDatasetRequest import ImportDatasetRequest
from app.Services.DatasetService import DatasetService
from database.seeders.MovieLensSeeder import seed_movielens_csvs


class DatasetController:
    @staticmethod
    def index(db: Session = Depends(get_db)):
        datasets = DatasetService.list_datasets(db)
        files = []
        if app_config.DATASETS_DIR.exists():
            for f in sorted(app_config.DATASETS_DIR.glob("*.csv")):
                files.append({"name": f.name, "size_kb": round(f.stat().st_size / 1024, 1)})
        return {"datasets": datasets, "storage_files": files}

    @staticmethod
    def store(payload: ImportDatasetRequest, db: Session = Depends(get_db)):
        if payload.reseed_default:
            seed_movielens_csvs(app_config.DATASETS_DIR, force=True)
        try:
            created = DatasetService.import_from_directory(
                db=db,
                directory=app_config.DATASETS_DIR,
                name=payload.name,
                source=payload.source,
                max_movies=payload.max_movies,
            )
            return {"message": "Dataset imported successfully", "dataset": created}
        except FileNotFoundError as exc:
            raise HTTPException(status_code=400, detail=str(exc))

    @staticmethod
    async def upload(
        name: str = Form("Uploaded MovieLens CSV"),
        source: str = Form("Custom Upload"),
        movies_file: UploadFile = File(...),
        ratings_file: Optional[UploadFile] = File(None),
        tags_file: Optional[UploadFile] = File(None),
        links_file: Optional[UploadFile] = File(None),
        db: Session = Depends(get_db),
    ):
        app_config.DATASETS_DIR.mkdir(parents=True, exist_ok=True)
        (app_config.DATASETS_DIR / "movies.csv").write_bytes(await movies_file.read())
        if ratings_file:
            (app_config.DATASETS_DIR / "ratings.csv").write_bytes(await ratings_file.read())
        if tags_file:
            (app_config.DATASETS_DIR / "tags.csv").write_bytes(await tags_file.read())
        if links_file:
            (app_config.DATASETS_DIR / "links.csv").write_bytes(await links_file.read())

        created = DatasetService.import_from_directory(
            db=db,
            directory=app_config.DATASETS_DIR,
            name=name,
            source=source,
            max_movies=2000,
        )
        return {"message": "Uploaded and imported successfully", "dataset": created}
