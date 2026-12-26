import React from "react";
import { Link } from "react-router-dom";
import { Layers, Star, Clock, Users, AlertTriangle } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { getClusterColor } from "@/lib/api";
import { AICollection, MovieItem, TrainingRun } from "@/types";

interface CollectionsResponse {
  published_model: TrainingRun | null;
  collections: AICollection[];
  noise: {
    cluster_id: number;
    name: string;
    size: number;
    description: string;
    sample_movies: MovieItem[];
  } | null;
}

export default function DiscoverCollectionsIndexPage() {
  const { data, loading } = useFetch<CollectionsResponse>("/discover/collections");

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-56 rounded-xl border border-zinc-800 bg-[#141419] animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
            <Layers className="h-7 w-7 text-[#E50914]" /> Collections générées par IA
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Familles de films issues dynamiquement du modèle de clustering publié.
          </p>
        </div>
        {data?.published_model && (
          <div className="rounded-lg border border-zinc-800 bg-[#141419] px-4 py-2 text-xs text-zinc-300">
            Modèle publié : <strong className="text-white">{data.published_model.name}</strong>
            {data.published_model.silhouette_score !== null && (
              <span className="ml-2 font-mono text-emerald-400">
                Silhouette {data.published_model.silhouette_score.toFixed(4)}
              </span>
            )}
          </div>
        )}
      </div>

      {!data || data.collections.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-16 text-center text-sm text-zinc-400">
          Aucun modèle de clustering n'est actuellement publié. Publiez un modèle depuis ML Studio.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {data.collections.map((col) => {
            const color = getClusterColor(col.cluster_id);
            return (
              <Link
                key={col.cluster_id}
                to={`/collections/${col.cluster_id}`}
                className="group relative overflow-hidden rounded-xl border border-zinc-800 bg-[#141419] p-5 hover:border-zinc-600 transition flex flex-col justify-between cursor-pointer"
              >
                <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: color }} />
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-mono text-zinc-500">CLUSTER #{col.cluster_id}</span>
                      <h2 className="text-lg font-bold text-white group-hover:text-[#E50914] transition">
                        {col.name}
                      </h2>
                    </div>
                    <span className="rounded-md bg-[#1C1C24] px-2.5 py-1 text-xs font-semibold text-zinc-200">
                      {col.size} films
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-zinc-400 leading-relaxed">{col.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {col.dominant_genres.map((g) => (
                      <span
                        key={g.genre}
                        className="rounded bg-[#1C1C24] border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300"
                      >
                        {g.genre} · {g.share}%
                      </span>
                    ))}
                  </div>

                  {/* Representative titles */}
                  <div className="mt-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      Exemples représentatifs
                    </p>
                    <p className="text-xs text-zinc-300 line-clamp-2">
                      {col.representative_movies.slice(0, 4).map((m) => m.clean_title).join(" · ")}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {col.avg_rating}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {col.avg_duration} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" /> {col.avg_popularity} notes
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* DBSCAN Noise handled separately */}
      {data?.noise && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> {data.noise.name} ({data.noise.size} films)
            </h3>
            <Link
              to="/collections/-1"
              className="text-xs font-medium text-amber-300 hover:underline"
            >
              Inspecter les outliers →
            </Link>
          </div>
          <p className="text-xs text-zinc-400">{data.noise.description}</p>
        </div>
      )}
    </div>
  );
}
