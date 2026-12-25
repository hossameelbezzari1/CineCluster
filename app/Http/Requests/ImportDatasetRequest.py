from typing import Optional
from pydantic import BaseModel, Field


class ImportDatasetRequest(BaseModel):
    name: str = Field(default="MovieLens Dataset", min_length=2, max_length=200)
    source: str = Field(default="MovieLens (GroupLens)", max_length=120)
    reseed_default: bool = Field(default=False)
    max_movies: Optional[int] = Field(default=None, ge=10, le=10000)
