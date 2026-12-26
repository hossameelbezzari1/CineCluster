from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from config.app import app_config, BASE_DIR
from app.Http.Middleware.cors import register_middleware
from app.Providers.AppServiceProvider import boot_application
from routes.api import router as api_router
from routes.discover import router as discover_router
from routes.auth import router as auth_router
from routes.user import router as user_router
from routes.admin import router as admin_router
from routes.web import router as web_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    boot_application()
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=f"{app_config.APP_NAME} — ML26-B18",
        description="CineCluster: Netflix-inspired AI Movie Discovery & ML Studio (MovieLens, SVD, t-SNE, K-Means, Agglomerative, DBSCAN)",
        version="2.0.0",
        lifespan=lifespan,
    )

    register_middleware(app)

    build_dir = BASE_DIR / "public" / "build"
    build_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/build", StaticFiles(directory=str(build_dir)), name="build")

    public_images = BASE_DIR / "public" / "images"
    public_images.mkdir(parents=True, exist_ok=True)
    app.mount("/images", StaticFiles(directory=str(public_images)), name="images")

    app.include_router(discover_router)
    app.include_router(auth_router)
    app.include_router(user_router)
    app.include_router(admin_router)
    app.include_router(api_router)
    app.include_router(web_router)

    return app
