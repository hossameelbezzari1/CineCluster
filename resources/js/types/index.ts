export interface MovieItem {
  id: number;
  movie_id: number;
  title: string;
  clean_title: string;
  release_year: number | null;
  genres: string[];
  genres_raw: string;
  avg_rating: number;
  rating_count: number;
  rating_std: number;
  duration_min: number;
  tag_count: number;
  imdb_id?: string | null;
  tmdb_id?: string | null;
  cluster_label?: number | null;
  tags?: string[];
  cluster_assignment?: {
    training_run_id: number;
    training_run_name: string;
    algorithm: string;
    cluster_label: number;
    svd_x: number;
    svd_y: number;
    tsne_x: number;
    tsne_y: number;
    silhouette_sample: number | null;
  } | null;
}

export interface TrainingRun {
  id: number;
  name: string;
  algorithm: "kmeans" | "agglomerative" | "dbscan" | string;
  n_clusters: number;
  params: Record<string, unknown>;
  reduction_method: string;
  silhouette_score: number | null;
  davies_bouldin_score: number | null;
  calinski_harabasz_score: number | null;
  n_movies: number;
  noise_count: number;
  status: string;
  created_at: string | null;
}

export interface ClusterExample {
  movie_id: number;
  title: string;
  genres: string[];
  avg_rating: number;
  rating_count: number;
  release_year: number;
  duration_min: number;
}

export interface ClusterProfile {
  cluster_id: number;
  name: string;
  size: number;
  avg_rating: number;
  avg_popularity: number;
  avg_year: number;
  avg_duration: number;
  avg_silhouette?: number | null;
  top_genres: { genre: string; count: number; share: number }[];
  examples: ClusterExample[];
}

export interface ScatterPoint {
  movie_id: number;
  title: string;
  genres: string[];
  avg_rating: number;
  rating_count: number;
  release_year: number;
  duration_min: number;
  cluster_label: number;
  svd_x: number;
  svd_y: number;
  tsne_x: number;
  tsne_y: number;
  silhouette_sample?: number;
}

export interface DatasetItem {
  id: number;
  name: string;
  source: string;
  movies_count: number;
  ratings_count: number;
  tags_count: number;
  status: string;
  file_path: string | null;
  created_at: string | null;
}

export interface NeighborMovie {
  movie_id: number;
  title: string;
  genres: string[];
  shared_genres: string[];
  avg_rating: number;
  rating_count: number;
  release_year: number;
  duration_min: number;
  similarity: number;
  similarity_pct: number;
  cluster_label: number | null;
  same_cluster: boolean;
}
