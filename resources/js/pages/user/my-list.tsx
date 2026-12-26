import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Trash2, Search } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiDelete } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PosterCard, PosterSkeleton } from "@/components/movies/PosterCard";
import { MovieItem } from "@/types";

export default function UserMyListPage() {
  const { user, notify } = useAuth();
  const { data, loading, reload } = useFetch<{ items: MovieItem[] }>(user ? "/user/watchlist" : "");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"added" | "rating" | "year">("added");

  const items = useMemo(() => {
    const list = (data?.items || []).filter((m) =>
      m.title.toLowerCase().includes(search.trim().toLowerCase())
    );
    if (sortBy === "rating") return [...list].sort((a, b) => b.avg_rating - a.avg_rating);
    if (sortBy === "year") return [...list].sort((a, b) => (b.release_year || 0) - (a.release_year || 0));
    return list;
  }, [data, search, sortBy]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Bookmark className="mx-auto h-10 w-10 text-[#E50914]" />
        <h1 className="text-2xl font-bold text-white">Ma Liste</h1>
        <p className="text-sm text-zinc-400">Connectez-vous pour enregistrer vos films à découvrir.</p>
        <Link to="/login?next=/my-list" className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white">
          Se connecter
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Ma Liste</h1>
          <p className="text-sm text-zinc-400 mt-1">{items.length} films sauvegardés</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer..."
              className="rounded-lg border border-zinc-800 bg-[#141419] pl-9 pr-3 py-2 text-sm text-white"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "added" | "rating" | "year")}
            className="rounded-lg border border-zinc-800 bg-[#141419] px-3 py-2 text-sm text-white"
          >
            <option value="added">Date d'ajout</option>
            <option value="rating">Note MovieLens</option>
            <option value="year">Année de sortie</option>
          </select>
        </div>
      </div>

      {loading ? (
        <PosterSkeleton count={6} />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-16 text-center space-y-3">
          <p className="text-sm text-zinc-400">Votre liste est vide pour le moment.</p>
          <Link to="/browse" className="inline-block rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white">
            Explorer le catalogue
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((m) => (
            <div key={m.movie_id} className="relative group">
              <PosterCard movie={m} />
              <button
                type="button"
                title="Retirer de Ma Liste"
                onClick={async () => {
                  await apiDelete(`/user/watchlist/${m.movie_id}`);
                  notify(`« ${m.clean_title} » retiré de Ma Liste`, "info");
                  reload();
                }}
                className="absolute right-2 bottom-20 z-10 rounded-full bg-black/80 p-1.5 text-zinc-300 opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:text-white transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
