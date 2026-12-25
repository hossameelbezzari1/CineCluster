import React, { useState } from "react";
import { Search } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, LoadingState } from "@/components/ui/Card";
import { MovieCard } from "@/components/movies/MovieCard";
import { MovieItem } from "@/types";

interface MoviesResponse {
  data: MovieItem[];
  meta: { total: number; page: number; per_page: number; total_pages: number };
  genres: string[];
}

export default function MoviesIndexPage() {
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("all");
  const [sortBy, setSortBy] = useState("rating_count");
  const [page, setPage] = useState(1);

  const { data, loading } = useFetch<MoviesResponse>("/movies", {
    search,
    genre,
    sort_by: sortBy,
    sort_dir: sortBy === "title" ? "asc" : "desc",
    page,
    per_page: 24,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Catalogue de films</h2>
        <p className="mt-1 text-sm text-secondary">
          Explorez les films MovieLens avec leurs genres, notes moyennes, durées et clusters assignés.
        </p>
      </div>

      {/* Filters */}
      <Card className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Rechercher un titre (ex: Matrix, Inception, Toy Story)..."
            className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={genre}
          onChange={(e) => {
            setGenre(e.target.value);
            setPage(1);
          }}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">Tous les genres</option>
          {data?.genres.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
        >
          <option value="rating_count">Popularité (nb notes)</option>
          <option value="avg_rating">Meilleures notes</option>
          <option value="release_year">Année de sortie</option>
          <option value="duration_min">Durée (min)</option>
          <option value="title">Titre (A-Z)</option>
        </select>
      </Card>

      {loading ? (
        <LoadingState message="Chargement des films..." />
      ) : (
        <>
          <p className="text-xs text-secondary">
            {data?.meta.total ?? 0} films trouvés · Page {data?.meta.page} / {data?.meta.total_pages}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {data?.data.map((movie) => (
              <MovieCard key={movie.movie_id} movie={movie} />
            ))}
          </div>

          {data && data.meta.total_pages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-secondary disabled:opacity-40 hover:border-indigo-500/40"
              >
                Précédent
              </button>
              <span className="text-sm text-secondary px-2">
                {page} / {data.meta.total_pages}
              </span>
              <button
                disabled={page >= data.meta.total_pages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm text-secondary disabled:opacity-40 hover:border-indigo-500/40"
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
