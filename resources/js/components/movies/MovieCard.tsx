import React from "react";
import { Link } from "react-router-dom";
import { Star, Clock, Users } from "lucide-react";
import { MovieItem } from "@/types";
import { getClusterColor } from "@/lib/api";

export function MovieCard({ movie }: { movie: MovieItem }) {
  return (
    <Link
      to={`/movies/${movie.movie_id}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/70 p-4 transition hover:border-indigo-500/40 hover:bg-slate-50 dark:hover:bg-zinc-900"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900 dark:text-zinc-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition line-clamp-2">
            {movie.clean_title}
          </h3>
          {movie.cluster_label !== undefined && movie.cluster_label !== null && (
            <span
              className="shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700"
              title="Cluster assigné"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: getClusterColor(movie.cluster_label) }}
              />
              {movie.cluster_label === -1 ? "Bruit" : `C${movie.cluster_label}`}
            </span>
          )}
        </div>

        <p className="mt-1 text-xs text-muted-foreground">{movie.release_year ?? "N/A"}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {movie.genres.slice(0, 4).map((g) => (
            <span
              key={g}
              className="rounded-md bg-slate-100 dark:bg-zinc-800/90 px-2 py-0.5 text-[11px] text-slate-700 dark:text-zinc-300"
            >
              {g}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-200 dark:border-zinc-800/80 pt-3 text-xs text-slate-500 dark:text-zinc-400">
        <span className="inline-flex items-center gap-1 text-amber-500 dark:text-amber-400 font-medium">
          <Star className="h-3.5 w-3.5 fill-amber-700 dark:fill-amber-400" />
          {movie.avg_rating.toFixed(2)}
        </span>
        <span className="inline-flex items-center gap-1">
          <Users className="h-3.5 w-3.5" />
          {movie.rating_count}
        </span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {movie.duration_min}m
        </span>
      </div>
    </Link>
  );
}
