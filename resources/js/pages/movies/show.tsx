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
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-amber-400 transition"
      >
        <ArrowLeft className="h-4 w-4" /> Retour au catalogue
      </Link>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">{movie.clean_title}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-zinc-400">
              <span className="inline-flex items-center gap-1.5 text-amber-400 font-semibold">
                <Star className="h-4 w-4 fill-amber-400" /> {movie.avg_rating.toFixed(2)} / 5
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
              className="rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-2.5 text-right hover:border-amber-500/40 transition"
            >
              <div className="flex items-center justify-end gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: getClusterColor(movie.cluster_assignment.cluster_label) }}
                />
                <span className="text-sm font-semibold text-white">
                  {movie.cluster_assignment.cluster_label === -1
                    ? "Bruit (-1)"
                    : `Cluster #${movie.cluster_assignment.cluster_label}`}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                {movie.cluster_assignment.training_run_name}
              </p>
            </Link>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {movie.genres.map((g) => (
            <Badge key={g} className="bg-amber-500/10 border-amber-500/30 text-amber-300">
              {g}
            </Badge>
          ))}
        </div>

        {movie.tags && movie.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Tag className="h-3.5 w-3.5 text-zinc-500" />
            {movie.tags.map((t) => (
              <span
                key={t}
                className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs text-zinc-300"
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
          <Sparkles className="h-5 w-5 text-amber-400" />
          <h3 className="text-base font-semibold text-white">
            Films voisins recommandés (similarité cosinus)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {recs?.neighbors.map((n) => (
            <Link
              key={n.movie_id}
              to={`/movies/${n.movie_id}`}
              className="rounded-lg border border-zinc-800 bg-zinc-950/70 p-3.5 hover:border-amber-500/40 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-zinc-100">{n.title}</p>
                <span className="shrink-0 rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-mono text-emerald-400">
                  {n.similarity_pct}%
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-400">{n.genres.join(" · ")}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                <span className="text-amber-400">★ {n.avg_rating}</span>
                <span>{n.same_cluster ? "Même cluster ✓" : `Cluster #${n.cluster_label}`}</span>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
