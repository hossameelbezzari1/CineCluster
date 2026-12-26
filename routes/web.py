import json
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


SPA_ROUTES = [
    "/",
    "/browse",
    "/search",
    "/movies",
    "/movies/{movie_id}",
    "/collections",
    "/collections/{cluster_id}",
    "/recommendations",
    "/my-list",
    "/favorites",
    "/history",
    "/ratings",
    "/profile",
    "/settings",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/datasets",
    "/datasets/create",
    "/preprocessing",
    "/reduction",
    "/clustering",
    "/clustering/create",
    "/clustering/{run_id}",
    "/evaluation",
    "/admin",
    "/admin/{full_path:path}",
]

for _path in SPA_ROUTES:
    router.add_api_route(_path, _render_spa, methods=["GET"])
