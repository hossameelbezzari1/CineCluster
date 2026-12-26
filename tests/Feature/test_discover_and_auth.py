import uuid
from fastapi.testclient import TestClient
from main import app


def test_discover_auth_user_and_admin_rbac():
    with TestClient(app) as client:
        # 1. Public Discover endpoints work without auth
        r = client.get("/api/discover/home")
        assert r.status_code == 200
        home = r.json()
        assert home["hero"] is not None
        assert len(home["sections"]["popular"]) > 0
        assert len(home["collections"]) > 0

        r = client.get("/api/discover/movies?sort_by=avg_rating&per_page=10")
        assert r.status_code == 200
        first_mid = r.json()["data"][0]["movie_id"]

        r = client.get(f"/api/discover/movies/{first_mid}")
        assert r.status_code == 200
        assert r.json()["movie"]["movie_id"] == first_mid

        r = client.get("/api/discover/search?q=Matrix")
        assert r.status_code == 200
        assert len(r.json()["results"]) >= 1

        r = client.get("/api/discover/collections")
        assert r.status_code == 200
        cols = r.json()["collections"]
        assert len(cols) >= 1
        col_id = cols[0]["cluster_id"]

        r = client.get(f"/api/discover/collections/{col_id}")
        assert r.status_code == 200
        assert len(r.json()["movies"]) >= 1

        # 2. Admin endpoints reject unauthenticated requests (401)
        r = client.get("/api/admin/models")
        assert r.status_code == 401

        # 3. Register a standard user
        email = f"tester_{uuid.uuid4().hex[:8]}@cinecluster.local"
        r = client.post(
            "/api/auth/register",
            json={"name": "Test User", "email": email, "password": "Password123!"},
        )
        assert r.status_code == 200
        user_token = r.json()["access_token"]
        user_headers = {"Authorization": f"Bearer {user_token}"}

        # Standard user cannot access admin endpoints (403)
        r = client.get("/api/admin/models", headers=user_headers)
        assert r.status_code == 403

        # 4. User watchlist, favorites, ratings, history & personalized recs
        r = client.post(f"/api/user/watchlist/{first_mid}", headers=user_headers)
        assert r.status_code == 200
        r = client.post(f"/api/user/favorites/{first_mid}", headers=user_headers)
        assert r.status_code == 200
        r = client.put(f"/api/user/ratings/{first_mid}", json={"rating": 5}, headers=user_headers)
        assert r.status_code == 200

        r = client.get("/api/user/recommendations", headers=user_headers)
        assert r.status_code == 200
        rec_data = r.json()
        assert rec_data["mode"] == "personalized_vector"
        assert len(rec_data["recommendations"]) > 0

        r = client.get("/api/user/profile", headers=user_headers)
        assert r.status_code == 200
        assert r.json()["stats"]["favorites_count"] >= 1

        # 5. Admin login & RBAC access
        r = client.post(
            "/api/auth/login",
            json={"email": "admin@cinecluster.local", "password": "Admin123!"},
        )
        assert r.status_code == 200
        admin_token = r.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        r = client.get("/api/admin/models", headers=admin_headers)
        assert r.status_code == 200
        models = r.json()["models"]
        assert len(models) >= 1

        # Publish a model
        r = client.post(f"/api/admin/models/{models[0]['id']}/publish", headers=admin_headers)
        assert r.status_code == 200

        # TMDB status
        r = client.get("/api/admin/integrations/tmdb/status", headers=admin_headers)
        assert r.status_code == 200
        assert "total_movies" in r.json()

        # Admin users list
        r = client.get("/api/admin/users", headers=admin_headers)
        assert r.status_code == 200
        assert len(r.json()["users"]) >= 2

        # 6. SPA routes render cleanly
        for path in ["/", "/browse", "/search", "/collections", "/recommendations", "/login", "/admin", "/admin/models"]:
            rw = client.get(path)
            assert rw.status_code == 200
