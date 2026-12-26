import React from "react";
import { Link } from "react-router-dom";
import { Heart, Bookmark, Star, Settings } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { useAuth } from "@/contexts/AuthContext";
import { UserItem } from "@/types";

interface ProfileResponse {
  user: UserItem;
  stats: { favorites_count: number; watchlist_count: number; ratings_count: number };
  favorite_genres: string[];
}

export default function UserProfilePage() {
  const { user } = useAuth();
  const { data, loading } = useFetch<ProfileResponse>(user ? "/user/profile" : "");

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Profil</h1>
        <Link to="/login?next=/profile" className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white">
          Se connecter
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-[#141419] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-[#E50914] text-2xl font-extrabold uppercase text-white">
            {user.name.slice(0, 1)}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">{user.name}</h1>
            <p className="text-sm text-zinc-400">{user.email}</p>
            <span className="mt-1 inline-block rounded bg-[#1C1C24] px-2 py-0.5 text-[11px] font-mono uppercase text-zinc-300">
              {user.role}
            </span>
          </div>
        </div>
        <Link
          to="/settings"
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-[#1C1C24] px-4 py-2 text-xs font-medium text-white hover:border-zinc-500"
        >
          <Settings className="h-4 w-4" /> Paramètres
        </Link>
      </div>

      {!loading && data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to="/favorites" className="rounded-xl border border-zinc-800 bg-[#141419] p-5 hover:border-zinc-600">
              <Heart className="h-5 w-5 text-[#E50914]" />
              <p className="mt-3 text-2xl font-bold text-white">{data.stats.favorites_count}</p>
              <p className="text-xs text-zinc-400">Films favoris</p>
            </Link>
            <Link to="/my-list" className="rounded-xl border border-zinc-800 bg-[#141419] p-5 hover:border-zinc-600">
              <Bookmark className="h-5 w-5 text-sky-400" />
              <p className="mt-3 text-2xl font-bold text-white">{data.stats.watchlist_count}</p>
              <p className="text-xs text-zinc-400">Films dans Ma Liste</p>
            </Link>
            <Link to="/ratings" className="rounded-xl border border-zinc-800 bg-[#141419] p-5 hover:border-zinc-600">
              <Star className="h-5 w-5 text-amber-400" />
              <p className="mt-3 text-2xl font-bold text-white">{data.stats.ratings_count}</p>
              <p className="text-xs text-zinc-400">Films notés</p>
            </Link>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-[#141419] p-5 space-y-3">
            <h2 className="text-base font-bold text-white">Genres préférés détectés</h2>
            {data.favorite_genres.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {data.favorite_genres.map((g) => (
                  <Link
                    key={g}
                    to={`/browse?genres=${encodeURIComponent(g)}`}
                    className="rounded-full border border-zinc-700 bg-[#1C1C24] px-3 py-1 text-xs text-zinc-200 hover:border-[#E50914]"
                  >
                    {g}
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-400">
                Aimez ou notez quelques films pour faire apparaître vos genres favoris.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
