import React from "react";
import { Link } from "react-router-dom";
import { Heart, Trash2, Sparkles } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiDelete } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PosterCard, PosterSkeleton } from "@/components/movies/PosterCard";
import { MovieItem } from "@/types";

export default function UserFavoritesPage() {
  const { user, notify } = useAuth();
  const { data, loading, reload } = useFetch<{ items: MovieItem[] }>(user ? "/user/favorites" : "");

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Heart className="mx-auto h-10 w-10 text-[#E50914]" />
        <h1 className="text-2xl font-bold text-white">Mes Favoris</h1>
        <p className="text-sm text-zinc-400">Connectez-vous pour retrouver vos films aimés.</p>
        <Link to="/login?next=/favorites" className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white">
          Se connecter
        </Link>
      </div>
    );
  }

  const items = data?.items || [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Mes Favoris</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Vos films aimés alimentent directement votre vecteur de recommandations personnalisées.
          </p>
        </div>
        <Link
          to="/recommendations"
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C11119]"
        >
          <Sparkles className="h-3.5 w-3.5" /> Recommandations depuis mes favoris
        </Link>
      </div>

      {loading ? (
        <PosterSkeleton count={6} />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-16 text-center text-sm text-zinc-400">
          Aucun favori pour l'instant. Cliquez sur « Aimer » dans la fiche d'un film.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {items.map((m) => (
            <div key={m.movie_id} className="relative group">
              <PosterCard movie={m} />
              <button
                type="button"
                title="Retirer des favoris"
                onClick={async () => {
                  await apiDelete(`/user/favorites/${m.movie_id}`);
                  notify(`« ${m.clean_title} » retiré des favoris`, "info");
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
