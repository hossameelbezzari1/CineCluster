import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, Star, Clock, ArrowRight } from "lucide-react";
import { apiGet } from "@/lib/api";
import { MovieItem } from "@/types";

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

const RECENT_KEY = "cinecluster_recent_searches";

export function SearchModal({ open, onClose }: SearchModalProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MovieItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiGet<{ results: MovieItem[] }>("/discover/search", {
          q: query.trim(),
          limit: 8,
        });
        setResults(res.results);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const goToSearchPage = () => {
    saveRecent(query);
    onClose();
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/75 pt-20 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-xl border border-zinc-800 bg-[#141419] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3.5">
          <Search className="h-5 w-5 text-zinc-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && query.trim()) goToSearchPage();
            }}
            placeholder="Rechercher un film, un genre, un réalisateur..."
            className="flex-1 bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="space-y-3 p-2">
              {recent.length > 0 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                    Recherches récentes
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {recent.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setQuery(r)}
                        className="rounded-full border border-zinc-800 bg-[#1C1C24] px-3 py-1 text-xs text-zinc-300 hover:border-zinc-600 hover:text-white cursor-pointer"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-xs text-zinc-500">
                Astuce : appuyez sur <kbd className="rounded bg-zinc-800 px-1.5 py-0.5 text-[11px] text-zinc-300">Ctrl+K</kbd> n'importe où pour ouvrir la recherche rapide.
              </p>
            </div>
          ) : loading ? (
            <p className="py-8 text-center text-xs text-zinc-400">Recherche en cours...</p>
          ) : results.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-400">
              Aucun film trouvé pour « {query} ».
            </p>
          ) : (
            <div className="space-y-1">
              {results.map((m) => (
                <button
                  key={m.movie_id}
                  type="button"
                  onClick={() => {
                    saveRecent(query);
                    onClose();
                    navigate(`/movies/${m.movie_id}`);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[#1C1C24] transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{m.clean_title}</p>
                    <p className="truncate text-xs text-zinc-400">
                      {m.release_year} · {m.genres.join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                      <Star className="h-3 w-3 fill-amber-400" /> {m.avg_rating.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {m.duration_min}m
                    </span>
                  </div>
                </button>
              ))}
              <button
                type="button"
                onClick={goToSearchPage}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-800 bg-[#1C1C24] py-2 text-xs font-medium text-zinc-200 hover:border-zinc-600 cursor-pointer"
              >
                Voir tous les résultats pour « {query} » <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
