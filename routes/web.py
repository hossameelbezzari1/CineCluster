import json
from pathlib import Path
from fastapi import APIRouter, Request
from fastapi.templating import Jinja2Templates

from config.app import BASE_DIR

router = APIRouter()

templates = Jinja2Templates(directory=str(BASE_DIR / "resources" / "views"))


def _get_vite_assets() -> dict:
    manifest_path = BASE_DIR / "public" / "build" / ".vite" / "manifest.json"
    if not manifest_path.exists():
        manifest_path = BASE_DIR / "public" / "build" / "manifest.json"
    if manifest_path.exists():
        try:
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
            entry = manifest.get("resources/js/app.tsx") or next(iter(manifest.values()), {})
            js_file = entry.get("file")
            css_files = entry.get("css", [])
            return {
                "prod": True,
                "js": f"/build/{js_file}" if js_file else None,
                "css": [f"/build/{c}" for c in css_files],
            }
        except Exception:
            pass
    return {"prod": False, "js": None, "css": []}


def _render_spa(request: Request):
    assets = _get_vite_assets()
    return templates.TemplateResponse(
        request=request,
        name="app.html",
        context={"assets": assets},
    )


@router.get("/")
def dashboard(request: Request):
    return _render_spa(request)


@router.get("/movies")
def movies(request: Request):
    return _render_spa(request)


@router.get("/movies/{movie_id}")
def movie_show(request: Request, movie_id: int):
    return _render_spa(request)


@router.get("/datasets")
def datasets(request: Request):
    return _render_spa(request)


@router.get("/datasets/create")
def datasets_create(request: Request):
    return _render_spa(request)


@router.get("/preprocessing")
def preprocessing(request: Request):
    return _render_spa(request)


@router.get("/reduction")
def reduction(request: Request):
    return _render_spa(request)


@router.get("/clustering")
def clustering(request: Request):
    return _render_spa(request)


@router.get("/clustering/create")
def clustering_create(request: Request):
    return _render_spa(request)


@router.get("/clustering/{run_id}")
def clustering_show(request: Request, run_id: int):
    return _render_spa(request)


@router.get("/evaluation")
def evaluation(request: Request):
    return _render_spa(request)


@router.get("/recommendations")
def recommendations(request: Request):
    return _render_spa(request)
