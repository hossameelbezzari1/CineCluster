from sqlalchemy import Column, Integer, Float, ForeignKey
from sqlalchemy.orm import relationship
from config.database import Base


class MovieCluster(Base):
    __tablename__ = "movie_clusters"

    id = Column(Integer, primary_key=True, index=True)
    training_run_id = Column(Integer, ForeignKey("training_runs.id", ondelete="CASCADE"), nullable=False, index=True)
    movie_id = Column(Integer, ForeignKey("movies.movie_id", ondelete="CASCADE"), nullable=False, index=True)
    cluster_label = Column(Integer, nullable=False, index=True)
    svd_x = Column(Float, nullable=False, default=0.0)
    svd_y = Column(Float, nullable=False, default=0.0)
    tsne_x = Column(Float, nullable=False, default=0.0)
    tsne_y = Column(Float, nullable=False, default=0.0)
    silhouette_sample = Column(Float, nullable=True)

    training_run = relationship("TrainingRun", back_populates="assignments")
    movie = relationship("Movie", back_populates="cluster_assignments")
