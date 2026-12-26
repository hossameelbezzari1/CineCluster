import React from "react";
import { Link } from "react-router-dom";
import { Star, Trash2 } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiDelete, apiPut } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { MovieItem } from "@/types";

export default function UserRatingsPage() {
  const { user, notify } = useAuth();
  const { data, loading, reload } = useFetch<{ items: MovieItem[] }>(user ? "/user/ratings" : "");

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <Star className="mx-auto h-10 w-10 text-[#E50914]" />
        <h1 className="text-2xl font-bold text-white">Mes Notes</h1>
        <Link to="/login?next=/ratings" className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white">
          Se connecter
        </Link>
      </div>
    );
  }

  const items = data?.items || [];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Mes Notes Personnelles</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Stockées séparément du dataset académique MovieLens et utilisées pour affiner vos recommandations.
        </p>
      </div>

      {loading ? (
        <div className="h-40 rounded-xl bg-[#141419] animate-pulse border border-zinc-800" />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-14 text-center text-sm text-zinc-400">
          Vous n'avez encore noté aucun film.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((m) => (
            <div
              key={m.movie_id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#141419] p-4"
            >
              <div>
                <Link to={`/movies/${m.movie_id}`} className="font-semibold text-white hover:text-[#E50914]">
                  {m.clean_title}
                </Link>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Moyenne MovieLens : <strong className="text-zinc-200">★ {m.avg_rating.toFixed(2)}</strong>
                  {m.rated_at && ` · Noté le ${new Date(m.rated_at).toLocaleDateString()}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={async () => {
                        await apiPut(`/user/ratings/${m.movie_id}`, { rating: s });
                        notify(`Note mise à jour : ${s}/5`, "success");
                        reload();
                      }}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          (m.user_rating || 0) >= s ? "fill-amber-400 text-amber-400" : "text-zinc-600"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiDelete(`/user/ratings/${m.movie_id}`);
                    notify("Note supprimée", "info");
                    reload();
                  }}
                  className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
