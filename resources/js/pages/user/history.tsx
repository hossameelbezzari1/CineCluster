import React from "react";
import { Link } from "react-router-dom";
import { History, Trash2, Clock } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiDelete } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { MovieItem } from "@/types";

interface HistoryEntry {
  history_id: number;
  event_type: string;
  viewed_at: string;
  movie: MovieItem;
}

export default function UserHistoryPage() {
  const { user, notify } = useAuth();
  const { data, loading, reload } = useFetch<{ items: HistoryEntry[] }>(user ? "/user/history" : "");

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <History className="mx-auto h-10 w-10 text-[#E50914]" />
        <h1 className="text-2xl font-bold text-white">Historique d'exploration</h1>
        <Link to="/login?next=/history" className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white">
          Se connecter
        </Link>
      </div>
    );
  }

  const items = data?.items || [];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Historique d'exploration</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Fiches films consultées récemment (n'indique pas que le film a été visionné en entier).
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={async () => {
              await apiDelete("/user/history");
              notify("Historique effacé", "info");
              reload();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-[#141419] px-3 py-2 text-xs text-zinc-300 hover:border-red-500/50 hover:text-red-400 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Tout effacer
          </button>
        )}
      </div>

      {loading ? (
        <div className="h-40 rounded-xl bg-[#141419] animate-pulse border border-zinc-800" />
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-14 text-center text-sm text-zinc-400">
          Aucun historique enregistré.
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.history_id}
              className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-[#141419] p-4"
            >
              <Link to={`/movies/${item.movie.movie_id}`} className="min-w-0 flex-1 hover:text-[#E50914] transition">
                <p className="font-semibold text-white truncate">{item.movie.clean_title}</p>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {item.movie.genres.join(" · ")} ·{" "}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {new Date(item.viewed_at).toLocaleString()}
                  </span>
                </p>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await apiDelete(`/user/history/${item.history_id}`);
                  reload();
                }}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-800 hover:text-red-400 cursor-pointer"
                aria-label="Supprimer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
