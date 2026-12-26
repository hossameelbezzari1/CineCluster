import React from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, RotateCcw } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { PosterCard, PosterSkeleton } from "@/components/movies/PosterCard";
import { MovieItem } from "@/types";

interface BrowseResponse {
  data: MovieItem[];
  meta: { total: number; page: number; per_page: number; total_pages: number };
  genres: string[];
  clusters: { cluster_id: number; name: string }[];
}

export default function DiscoverBrowsePage() {
  const [params, setParams] = useSearchParams();

  const search = params.get("search") || "";
  const selectedGenres = (params.get("genres") || "").split(",").filter(Boolean);
  const yearMin = params.get("year_min") || "";
  const yearMax = params.get("year_max") || "";
  const ratingMin = params.get("rating_min") || "";
  const durationMax = params.get("duration_max") || "";
  const clusterId = params.get("cluster_id") || "";
  const sortBy = params.get("sort_by") || "rating_count";
  const page = parseInt(params.get("page") || "1", 10);

  const { data, loading } = useFetch<BrowseResponse>("/discover/movies", {
    search,
    genres: selectedGenres.join(","),
    year_min: yearMin,
    year_max: yearMax,
    rating_min: ratingMin,
    duration_max: durationMax,
    cluster_id: clusterId,
    sort_by: sortBy,
    sort_dir: sortBy === "title" ? "asc" : "desc",
    page,
    per_page: 24,
  });

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setParams(next);
  };

  const toggleGenre = (g: string) => {
    const next = selectedGenres.includes(g)
      ? selectedGenres.filter((x) => x !== g)
      : [...selectedGenres, g];
    updateParam("genres", next.join(","));
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Explorer le catalogue
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Filtrez par genres multiples, note MovieLens, durée, année ou collection IA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setParams(new URLSearchParams())}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#141419] px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-600 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser
        </button>
      </div>

      {/* Filter Panel */}
      <div className="rounded-xl border border-zinc-800 bg-[#141419] p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              value={search}
              onChange={(e) => updateParam("search", e.target.value)}
              placeholder="Filtrer par titre..."
              className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] pl-9 pr-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <select
            value={clusterId}
            onChange={(e) => updateParam("cluster_id", e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
          >
            <option value="">Toutes les collections IA</option>
            {data?.clusters.map((c) => (
              <option key={c.cluster_id} value={c.cluster_id}>
                C#{c.cluster_id} — {c.name}
              </option>
            ))}
          </select>

          <select
            value={ratingMin}
            onChange={(e) => updateParam("rating_min", e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
          >
            <option value="">Note min (toutes)</option>
            <option value="3.5">★ 3.5+</option>
            <option value="4.0">★ 4.0+</option>
            <option value="4.3">★ 4.3+</option>
          </select>

          <input
            type="number"
            value={yearMin}
            onChange={(e) => updateParam("year_min", e.target.value)}
            placeholder="Année min (ex: 1995)"
            className="rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
          />

          <select
            value={sortBy}
            onChange={(e) => updateParam("sort_by", e.target.value)}
            className="rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
          >
            <option value="rating_count">Tri : Popularité</option>
            <option value="avg_rating">Tri : Note MovieLens</option>
            <option value="release_year">Tri : Date de sortie</option>
            <option value="duration_min">Tri : Durée</option>
            <option value="title">Tri : Titre (A-Z)</option>
          </select>
        </div>

        {/* Multi-genre chips */}
        {data?.genres && data.genres.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-500 mr-1" />
            {data.genres.map((g) => {
              const active = selectedGenres.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => toggleGenre(g)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-[#E50914] text-white"
                      : "bg-[#1C1C24] text-zinc-300 hover:bg-zinc-700 hover:text-white"
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <PosterSkeleton count={12} />
      ) : !data || data.data.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-16 text-center text-sm text-zinc-400">
          Aucun film ne correspond à vos critères de filtrage.
        </div>
      ) : (
        <>
          <p className="text-xs text-zinc-400">
            {data.meta.total} films trouvés · Page {data.meta.page} / {data.meta.total_pages}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {data.data.map((m) => (
              <PosterCard key={m.movie_id} movie={m} />
            ))}
          </div>

          {data.meta.total_pages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateParam("page", String(page - 1))}
                className="rounded-lg border border-zinc-800 bg-[#141419] px-4 py-2 text-xs font-medium text-zinc-300 disabled:opacity-40 hover:border-zinc-600 cursor-pointer"
              >
                Précédent
              </button>
              <span className="text-xs text-zinc-400">
                {page} / {data.meta.total_pages}
              </span>
              <button
                type="button"
                disabled={page >= data.meta.total_pages}
                onClick={() => updateParam("page", String(page + 1))}
                className="rounded-lg border border-zinc-800 bg-[#141419] px-4 py-2 text-xs font-medium text-zinc-300 disabled:opacity-40 hover:border-zinc-600 cursor-pointer"
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
