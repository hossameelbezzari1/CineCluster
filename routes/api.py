from fastapi import APIRouter

from app.Http.Controllers.DashboardController import DashboardController
from app.Http.Controllers.MovieController import MovieController
from app.Http.Controllers.DatasetController import DatasetController
from app.Http.Controllers.PreprocessingController import PreprocessingController
from app.Http.Controllers.ReductionController import ReductionController
from app.Http.Controllers.ClusteringController import ClusteringController
from app.Http.Controllers.EvaluationController import EvaluationController
from app.Http.Controllers.RecommendationController import RecommendationController

router = APIRouter(prefix="/api")

# Dashboard
router.get("/dashboard")(DashboardController.index)

# Movies
router.get("/movies")(MovieController.index)
router.get("/movies/{movie_id}")(MovieController.show)

# Datasets
router.get("/datasets")(DatasetController.index)
router.post("/datasets/import")(DatasetController.store)
router.post("/datasets/upload")(DatasetController.upload)

# Preprocessing
router.get("/preprocessing")(PreprocessingController.index)

# Dimensionality Reduction (SVD & t-SNE)
router.get("/reduction")(ReductionController.index)

# Clustering (K-Means, Agglomerative, DBSCAN)
router.get("/clustering")(ClusteringController.index)
router.post("/clustering/train")(ClusteringController.store)
router.get("/clustering/{run_id}")(ClusteringController.show)
router.delete("/clustering/{run_id}")(ClusteringController.destroy)

# Evaluation
router.get("/evaluation")(EvaluationController.index)

# Bonus: Movie Neighbor Recommendations
router.get("/recommendations")(RecommendationController.index)
