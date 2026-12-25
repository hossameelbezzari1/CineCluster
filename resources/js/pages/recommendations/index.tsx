import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Sparkles, Search, Star, CheckCircle2 } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { NeighborMovie } from "@/types";
import { getClusterColor } from "@/lib/api";

interface RecommendationResponse {
  target: {
    movie_id: number;
    title: string;
    genres: string[];
    avg_rating: number;
    rating_count: number;
    release_year: number;
    duration_min: number;
    cluster_label: number | null;
  } | null;
  neighbors: NeighborMovie[];
  message?: string;
}

const QUICK_PICKS = [
  "The Matrix",
  "Toy Story",
  "The Godfather",
  "Spirited Away",
  "The Shining",
  "Interstellar",
  "Parasite",
  "Amelie",
];

export default function RecommendationsPage() {
  const [input, setInput] = useState("The Matrix");
  const [query, setQuery] = useState("The Matrix");
  const [topK, setTopK] = useState(8);

  const { data, loading } = useFetch<RecommendationResponse>("/recommendations", {
    title: query,
    top_k: topK,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim()) setQuery(input.trim());
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-600/10 px-3 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300 mb-2">
          <Sparkles className="h-3.5 w-3.5" /> ★ Défi Bonus — Recommandation par voisinage
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Suggérer des films voisins à partir d'un titre</h2>
        <p className="mt-1 text-sm text-secondary">
          Recherchez un film pour découvrir ses plus proches voisins dans l'espace vectoriel multi-genres & caractéristiques.
        </p>
      </div>

      <Card className="space-y-4">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Entrez un titre (ex: Inception, Spirited Away, Pulp Fiction)..."
              className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-sm text-foreground focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={topK}
            onChange={(e) => setTopK(parseInt(e.target.value, 10))}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
          >
            <option value={6}>Top 6 voisins</option>
            <option value={8}>Top 8 voisins</option>
            <option value={12}>Top 12 voisins</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
          >
            Rechercher
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Essayer :</span>
          {QUICK_PICKS.map((title) => (
            <button
              key={title}
              onClick={() => {
                setInput(title);
                setQuery(title);
              }}
              className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-secondary hover:border-indigo-500/40 hover:text-indigo-700 hover:dark:text-indigo-300 transition"
            >
              {title}
            </button>
          ))}
        </div>
      </Card>

      {loading ? (
        <LoadingState message="Calcul de la similarité cosinus..." />
      ) : !data?.target ? (
        <Card className="text-center text-sm text-secondary py-10">
          {data?.message || "Aucun film trouvé pour ce titre."}
        </Card>
      ) : (
        <>
          {/* Selected Movie */}
          <Card className="border-indigo-500/30 bg-indigo-600/5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-wider text-indigo-700 dark:text-indigo-400 font-semibold">
                  Film de référence
                </p>
                <Link
                  to={`/movies/${data.target.movie_id}`}
                  className="text-xl font-bold text-foreground hover:text-indigo-700 hover:dark:text-indigo-300 transition"
                >
                  {data.target.title}
                </Link>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {data.target.genres.map((g) => (
                    <Badge key={g} className="bg-indigo-600/15 border-indigo-500/30 text-indigo-700 dark:text-indigo-200">
                      {g}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="text-right text-sm text-secondary space-y-1">
                <p className="text-indigo-700 dark:text-indigo-400 font-semibold">★ {data.target.avg_rating} ({data.target.rating_count} notes)</p>
                <p className="text-xs text-secondary">
                  {data.target.duration_min} min ·{" "}
                  {data.target.cluster_label !== null
                    ? `Cluster #${data.target.cluster_label}`
                    : "Non assigné"}
                </p>
              </div>
            </div>
          </Card>

          {/* Neighbor Results */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.neighbors.map((n, idx) => (
              <Link
                key={n.movie_id}
                to={`/movies/${n.movie_id}`}
                className="group rounded-xl border border-border bg-surface/75 p-4 flex flex-col justify-between hover:border-indigo-500/40 transition"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono text-muted-foreground">#{idx + 1}</span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {n.similarity_pct}% similaire
                    </span>
                  </div>
                  <h4 className="font-semibold text-foreground group-hover:text-indigo-700 group-hover:dark:text-indigo-300 transition line-clamp-2">
                    {n.title}
                  </h4>
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {n.genres.map((g) => {
                      const shared = n.shared_genres.includes(g);
                      return (
                        <span
                          key={g}
                          className={`rounded px-1.5 py-0.5 text-[11px] ${
                            shared
                              ? "bg-indigo-600/20 text-indigo-700 dark:text-indigo-300"
                              : "bg-muted text-secondary"
                          }`}
                        >
                          {g}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-2.5 border-t border-border flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-400">
                    <Star className="h-3.5 w-3.5 fill-indigo-700 dark:fill-indigo-400" /> {n.avg_rating}
                  </span>
                  {n.same_cluster ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Même cluster
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-secondary">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: getClusterColor(n.cluster_label) }}
                      />
                      C{n.cluster_label}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
