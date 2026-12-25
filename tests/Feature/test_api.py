from fastapi.testclient import TestClient
from main import app


def test_api_endpoints_end_to_end():
    with TestClient(app) as client:
        # Dashboard
        r = client.get("/api/dashboard")
        assert r.status_code == 200
        dash = r.json()
        assert dash["kpis"]["movies_count"] > 0
        assert dash["kpis"]["training_runs_count"] >= 3

        # Movies index & show
        r = client.get("/api/movies?search=Matrix")
        assert r.status_code == 200
        movies_data = r.json()
        assert movies_data["meta"]["total"] >= 1
        first_id = movies_data["data"][0]["movie_id"]

        r = client.get(f"/api/movies/{first_id}")
        assert r.status_code == 200
        assert r.json()["movie_id"] == first_id

        # Datasets
        r = client.get("/api/datasets")
        assert r.status_code == 200
        assert len(r.json()["datasets"]) >= 1

        # Preprocessing
        r = client.get("/api/preprocessing")
        assert r.status_code == 200
        assert r.json()["n_genres"] > 0

        # Reduction (SVD + t-SNE)
        r = client.get("/api/reduction?n_components=8&perplexity=25")
        assert r.status_code == 200
        red = r.json()
        assert len(red["points"]) > 0
        assert red["svd"]["total_explained_variance"] > 0

        # Train a new clustering run
        r = client.post(
            "/api/clustering/train",
            json={"algorithm": "kmeans", "n_clusters": 5, "name": "Pytest K-Means k=5"},
        )
        assert r.status_code == 200
        trained = r.json()
        run_id = trained["run"]["id"]
        assert trained["run"]["n_clusters"] == 5
        assert len(trained["clusters"]) == 5

        # Cleanup created run
        r = client.delete(f"/api/clustering/{run_id}")
        assert r.status_code == 200

        # Evaluation
        r = client.get("/api/evaluation")
        assert r.status_code == 200
        assert len(r.json()["elbow_curve"]) > 0

        # Bonus: Recommendations
        r = client.get("/api/recommendations?title=Matrix&top_k=5")
        assert r.status_code == 200
        rec = r.json()
        assert rec["target"] is not None
        assert len(rec["neighbors"]) == 5

        # Web SPA routes
        for route in ["/", "/movies", "/clustering", "/evaluation", "/recommendations"]:
            rw = client.get(route)
            assert rw.status_code == 200
            assert "MovieCluster" in rw.text
