export interface UserItem {
  id: number;
  name: string;
  email: string;
  avatar?: string | null;
  role: "user" | "admin" | string;
  is_active: boolean;
  created_at?: string | null;
}

export interface CastMember {
  name: string;
  character?: string;
  profile_path?: string | null;
}

export interface MovieItem {
  id: number;
  movie_id: number;
  title: string;
  clean_title: string;
  original_title?: string | null;
  release_year: number | null;
  release_date?: string | null;
  genres: string[];
  genres_raw: string;
  avg_rating: number;
  rating_count: number;
  rating_std: number;
  duration_min: number;
  runtime_source?: "tmdb" | "synthetic" | string;
  tag_count: number;
  imdb_id?: string | null;
  tmdb_id?: string | null;
  poster_url?: string | null;
  backdrop_url?: string | null;
  overview?: string | null;
  trailer_key?: string | null;
  director?: string | null;
  cast?: CastMember[];
  original_language?: string | null;
  cluster_label?: number | null;
  tags?: string[];
  user_rating?: number;
  rated_at?: string | null;
  added_at?: string | null;
  liked_at?: string | null;
  cosine_similarity?: number | null;
  similarity_pct?: number | null;
  reason?: string;
  cluster_assignment?: {
    training_run_id: number;
    training_run_name: string;
    algorithm: string;
    cluster_label: number;
    svd_x?: number;
    svd_y?: number;
    tsne_x?: number;
    tsne_y?: number;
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
  is_published?: boolean;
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

export interface AICollection {
  cluster_id: number;
  name: string;
  description: string;
  size: number;
  avg_rating: number;
  avg_popularity: number;
  avg_duration: number;
  avg_year: number;
  dominant_genres: { genre: string; count: number; share: number }[];
  representative_movies: MovieItem[];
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
  cosine_similarity?: number;
  similarity_pct: number;
  cluster_label: number | null;
  same_cluster: boolean;
  poster_url?: string | null;
  backdrop_url?: string | null;
}

export interface TMDBStatusResponse {
  configured: boolean;
  total_movies: number;
  movies_with_tmdb_id: number;
  synced_count: number;
  with_poster: number;
  with_backdrop: number;
  with_real_runtime: number;
  missing_posters: number;
  missing_durations: number;
  coverage_pct: number;
  last_sync: {
    id: number;
    status: string;
    total_items: number;
    processed_items: number;
    failed_items: number;
    error_log?: string | null;
    started_at: string;
    completed_at?: string | null;
  } | null;
  sync_history: {
    id: number;
    status: string;
    total_items: number;
    processed_items: number;
    failed_items: number;
    started_at: string;
    completed_at?: string | null;
  }[];
}
