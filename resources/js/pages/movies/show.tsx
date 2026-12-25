import React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Star, Clock, Users, Calendar, Sparkles, Tag } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { MovieItem, NeighborMovie } from "@/types";
import { getClusterColor } from "@/lib/api";

interface RecsResponse {
  target: MovieItem | null;
  neighbors: NeighborMovie[];
}

export default function MovieShowPage() {
  const { movieId } = useParams();
  const { data: movie, loading } = useFetch<MovieItem>(`/movies/${movieId}`);
  const { data: recs } = useFetch<RecsResponse>("/recommendations", {
    movie_id: movieId,
    top_k: 6,
  });

  if (loading) return <LoadingState message="Chargement de la fiche film..." />;
  if (!movie) return <Card>Film introuvable.</Card>;

  return (
    <div className="space-y-6">
      <Link
        to="/movies"
        className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-indigo-700 hover:dark:text-indigo-400 transition"
      >
        <ArrowLeft className="h-4 w-4" /> Retour au catalogue
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{movie.clean_title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-secondary">
              <span className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400 font-semibold">
                <Star className="h-4 w-4 fill-indigo-700 dark:fill-indigo-400" /> {movie.avg_rating.toFixed(2)} / 5
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4" /> {movie.rating_count} notes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" /> {movie.duration_min} min
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4" /> {movie.release_year}
              </span>
            </div>
          </div>

          {movie.cluster_assignment && (
            <Link
              to={`/clustering/${movie.cluster_assignment.training_run_id}`}
              className="rounded-xl border border-border bg-surface px-4 py-2.5 text-right hover:border-indigo-500/40 transition"
            >
              <div className="flex items-center justify-end gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: getClusterColor(movie.cluster_assignment.cluster_label) }}
                />
                <span className="text-sm font-semibold text-foreground">
                  {movie.cluster_assignment.cluster_label === -1
                    ? "Bruit (-1)"
                    : `Cluster #${movie.cluster_assignment.cluster_label}`}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-secondary">
                {movie.cluster_assignment.training_run_name}
              </p>
            </Link>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {movie.genres.map((g) => (
            <Badge key={g} className="bg-indigo-600/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-300">
              {g}
            </Badge>
          ))}
        </div>

        {movie.tags && movie.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Tag className="h-3.5 w-3.5 text-muted-foreground" />
            {movie.tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-secondary"
              >
                #{t}
              </span>
            ))}
          </div>
        )}
      </Card>

      {/* Neighbor Movies */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-5 w-5 text-indigo-700 dark:text-indigo-400" />
          <h3 className="text-base font-semibold text-foreground">
            Films voisins recommandés (similarité cosinus)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {recs?.neighbors.map((n) => (
            <Link
              key={n.movie_id}
              to={`/movies/${n.movie_id}`}
              className="rounded-lg border border-border bg-surface/70 p-3.5 hover:border-indigo-500/40 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-foreground">{n.title}</p>
                <span className="shrink-0 rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-mono text-emerald-700 dark:text-emerald-400">
                  {n.similarity_pct}%
                </span>
              </div>
              <p className="mt-1 text-xs text-secondary">{n.genres.join(" · ")}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                <span className="text-indigo-700 dark:text-indigo-400">★ {n.avg_rating}</span>
                <span>{n.same_cluster ? "Même cluster ✓" : `Cluster #${n.cluster_label}`}</span>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
