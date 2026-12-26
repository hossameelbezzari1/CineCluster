import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Sparkles, Search, UserCheck } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { useAuth } from "@/contexts/AuthContext";
import { PosterCard, PosterSkeleton } from "@/components/movies/PosterCard";
import { MovieItem, NeighborMovie } from "@/types";

interface PersonalizedResponse {
  mode: string;
  message?: string;
  basis: { movie_id: number; title: string; genres: string[] }[];
  recommendations: MovieItem[];
}

interface TitleRecsResponse {
  target: MovieItem | null;
  neighbors: NeighborMovie[];
  message?: string;
}

const QUICK_PICKS = ["The Matrix", "Toy Story", "The Godfather", "Spirited Away", "Interstellar", "Parasite"];

export default function DiscoverRecommendationsPage() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const initialTitle = params.get("title") || "The Matrix";
  const [tab, setTab] = useState<"personal" | "title">(params.get("title") ? "title" : user ? "personal" : "title");
  const [input, setInput] = useState(initialTitle);
  const [query, setQuery] = useState(initialTitle);
  const [topK, setTopK] = useState(12);

  const personal = useFetch<PersonalizedResponse>(user ? "/user/recommendations" : "", { top_k: 12 });
  const byTitle = useFetch<TitleRecsResponse>("/discover/recommendations", { title: query, top_k: topK });

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E50914]/40 bg-[#E50914]/10 px-3 py-1 text-xs font-medium text-red-300 mb-2">
            <Sparkles className="h-3.5 w-3.5" /> Centre de Recommandations IA
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Recommandations par Similarité Cosinus</h1>
          <p className="text-sm text-zinc-400 mt-1">
            Découvrez des films proches d'un titre ou calculés depuis votre vecteur de préférences personnel.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-zinc-800 bg-[#141419] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => setTab("personal")}
            className={`rounded-md px-3.5 py-1.5 transition cursor-pointer ${
              tab === "personal" ? "bg-[#E50914] text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            Pour vous (Vecteur)
          </button>
          <button
            type="button"
            onClick={() => setTab("title")}
            className={`rounded-md px-3.5 py-1.5 transition cursor-pointer ${
              tab === "title" ? "bg-[#E50914] text-white" : "text-zinc-400 hover:text-white"
            }`}
          >
            À partir d'un film
          </button>
        </div>
      </div>

      {tab === "personal" ? (
        !user ? (
          <div className="rounded-xl border border-zinc-800 bg-[#141419] p-10 text-center space-y-4">
            <UserCheck className="mx-auto h-10 w-10 text-[#E50914]" />
            <h2 className="text-lg font-bold text-white">Connectez-vous pour des recommandations personnalisées</h2>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Aimez ou notez des films pour construire votre vecteur de préférences et recevoir des suggestions sur-mesure.
            </p>
            <Link
              to="/login?next=/recommendations"
              className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C11119]"
            >
              Se connecter
            </Link>
          </div>
        ) : personal.loading ? (
          <PosterSkeleton count={12} />
        ) : (
          <div className="space-y-6">
            <div className="rounded-xl border border-zinc-800 bg-[#141419] p-4 text-xs text-zinc-300 space-y-2">
              <p className="font-semibold text-white">{personal.data?.message}</p>
              {personal.data?.basis && personal.data.basis.length > 0 && (
                <p className="text-zinc-400">
                  Basé sur vos films aimés / bien notés :{" "}
                  <strong className="text-zinc-200">
                    {personal.data.basis.map((b) => b.title).join(", ")}
                  </strong>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {personal.data?.recommendations.map((m) => (
                <PosterCard
                  key={m.movie_id}
                  movie={m}
                  subtitle={m.reason}
                  similarityPct={m.similarity_pct}
                />
              ))}
            </div>
          </div>
        )
      ) : (
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-[#141419] p-4 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (input.trim()) setQuery(input.trim());
              }}
              className="flex flex-wrap gap-3"
            >
              <div className="relative flex-1 min-w-[240px]">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Entrez un titre (ex: Inception, Spirited Away, Matrix)..."
                  className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] pl-9 pr-3 py-2 text-sm text-white focus:border-[#E50914] focus:outline-none"
                />
              </div>
              <select
                value={topK}
                onChange={(e) => setTopK(parseInt(e.target.value, 10))}
                className="rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white"
              >
                <option value={6}>Top 6</option>
                <option value={12}>Top 12</option>
                <option value={18}>Top 18</option>
              </select>
              <button
                type="submit"
                className="rounded-lg bg-[#E50914] px-5 py-2 text-sm font-semibold text-white hover:bg-[#C11119] cursor-pointer"
              >
                Calculer
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-zinc-500">Essayer :</span>
              {QUICK_PICKS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setInput(t);
                    setQuery(t);
                  }}
                  className="rounded-full border border-zinc-800 bg-[#1C1C24] px-3 py-1 text-zinc-300 hover:border-[#E50914] hover:text-white cursor-pointer"
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {byTitle.loading ? (
            <PosterSkeleton count={12} />
          ) : !byTitle.data?.target ? (
            <div className="rounded-xl border border-zinc-800 bg-[#141419] py-12 text-center text-sm text-zinc-400">
              {byTitle.data?.message || "Aucun film trouvé."}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#E50914]/30 bg-[#E50914]/5 p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-red-400">
                    Film de référence
                  </span>
                  <Link
                    to={`/movies/${byTitle.data.target.movie_id}`}
                    className="block text-xl font-bold text-white hover:text-[#E50914]"
                  >
                    {byTitle.data.target.title}
                  </Link>
                  <p className="text-xs text-zinc-400 mt-1">{byTitle.data.target.genres.join(" · ")}</p>
                </div>
                <div className="text-right text-xs text-zinc-300">
                  <p className="text-amber-400 font-semibold">★ {byTitle.data.target.avg_rating}</p>
                  <p className="text-zinc-400">{byTitle.data.target.duration_min} min</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {byTitle.data.neighbors.map((n, idx) => (
                  <Link
                    key={n.movie_id}
                    to={`/movies/${n.movie_id}`}
                    className="rounded-xl border border-zinc-800 bg-[#141419] p-4 hover:border-zinc-600 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-mono text-zinc-500">#{idx + 1}</span>
                        <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-mono text-emerald-400">
                          cos {n.similarity.toFixed(3)} ({n.similarity_pct}%)
                        </span>
                      </div>
                      <h4 className="font-semibold text-white text-sm line-clamp-2">{n.title}</h4>
                      <p className="text-xs text-zinc-400 mt-1.5">
                        Genres partagés :{" "}
                        <span className="text-zinc-200">{n.shared_genres.join(", ") || "Profil proche"}</span>
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
                      <span className="text-amber-400">★ {n.avg_rating}</span>
                      <span>{n.same_cluster ? "Même collection ✓" : `Cluster #${n.cluster_label}`}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
