import React from "react";
import { Link } from "react-router-dom";
import { Star, Film } from "lucide-react";
import { ClusterProfile } from "@/types";
import { getClusterColor } from "@/lib/api";

export function ClusterCard({ cluster }: { cluster: ClusterProfile }) {
  const color = getClusterColor(cluster.cluster_id);
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-zinc-900/75 p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="h-3.5 w-3.5 rounded-full shrink-0"
              style={{ backgroundColor: color }}
            />
            <h3 className="font-semibold text-zinc-100">
              {cluster.cluster_id === -1
                ? "Bruit / Outliers"
                : `Cluster #${cluster.cluster_id} — ${cluster.name}`}
            </h3>
          </div>
          <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
            {cluster.size} films
          </span>
        </div>

        {/* Cluster Metrics */}
        <div className="mt-3 grid grid-cols-4 gap-2 rounded-lg bg-zinc-950/70 p-2.5 text-center border border-zinc-800/60">
          <div>
            <p className="text-[10px] uppercase text-zinc-500">Note moy.</p>
            <p className="text-sm font-semibold text-amber-400">★ {cluster.avg_rating}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-zinc-500">Popularité</p>
            <p className="text-sm font-semibold text-zinc-200">{cluster.avg_popularity}</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-zinc-500">Durée</p>
            <p className="text-sm font-semibold text-zinc-200">{cluster.avg_duration}m</p>
          </div>
          <div>
            <p className="text-[10px] uppercase text-zinc-500">Année</p>
            <p className="text-sm font-semibold text-zinc-200">{cluster.avg_year}</p>
          </div>
        </div>

        {/* Dominant genres */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {cluster.top_genres.map((g) => (
            <span
              key={g.genre}
              className="rounded-md border border-zinc-700/70 bg-zinc-800/70 px-2 py-0.5 text-[11px] text-zinc-200"
            >
              {g.genre} <span className="text-zinc-400">{g.share}%</span>
            </span>
          ))}
        </div>

        {/* Representative Examples */}
        <div className="mt-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1.5">
            <Film className="h-3.5 w-3.5" /> Exemples représentatifs
          </p>
          <ul className="space-y-1.5">
            {cluster.examples.slice(0, 5).map((ex) => (
              <li key={ex.movie_id}>
                <Link
                  to={`/movies/${ex.movie_id}`}
                  className="flex items-center justify-between rounded-md px-2 py-1 text-xs hover:bg-zinc-800/70 transition"
                >
                  <span className="text-zinc-200 truncate pr-2">{ex.title}</span>
                  <span className="shrink-0 inline-flex items-center gap-1 text-amber-400">
                    <Star className="h-3 w-3 fill-amber-400" />
                    {ex.avg_rating}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {cluster.avg_silhouette !== undefined && cluster.avg_silhouette !== null && (
        <div className="mt-4 border-t border-zinc-800 pt-2.5 flex items-center justify-between text-xs text-zinc-400">
          <span>Silhouette locale</span>
          <span className="font-mono font-semibold text-emerald-400">
            {cluster.avg_silhouette.toFixed(4)}
          </span>
        </div>
      )}
    </div>
  );
}
