from typing import Optional, Literal
from pydantic import BaseModel, Field


class TrainModelRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    algorithm: Literal["kmeans", "agglomerative", "dbscan"] = "kmeans"
    n_clusters: int = Field(default=6, ge=2, le=20)
    svd_components: int = Field(default=10, ge=2, le=30)
    tsne_perplexity: float = Field(default=30.0, ge=5.0, le=50.0)
    linkage: Literal["ward", "complete", "average", "single"] = "ward"
    eps: float = Field(default=1.75, gt=0.1, le=10.0)
    min_samples: int = Field(default=4, ge=2, le=30)
    genre_weight: float = Field(default=1.5, ge=0.2, le=5.0)
