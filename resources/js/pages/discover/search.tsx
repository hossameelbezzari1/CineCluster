import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search as SearchIcon } from "lucide-react";
import { apiGet } from "@/lib/api";
import { PosterCard, PosterSkeleton } from "@/components/movies/PosterCard";
import { MovieItem } from "@/types";

export default function DiscoverSearchPage() {
  const [params, setParams] = useSearchParams();
  const initialQ = params.get("q") || "";
  const [input, setInput] = useState(initialQ);
  const [results, setResults] = useState<MovieItem[]>([]);
  const [matchedGenres, setMatchedGenres] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const q = input.trim();
    const timer = setTimeout(async () => {
      if (q) setParams({ q }, { replace: true });
      else setParams({}, { replace: true });

      if (!q) {
        setResults([]);
        setMatchedGenres([]);
        return;
      }
      setLoading(true);
      try {
        const res = await apiGet<{ results: MovieItem[]; genres_matched: string[] }>(
          "/discover/search",
          { q, limit: 36 }
        );
        setResults(res.results);
        setMatchedGenres(res.genres_matched);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 240);
    return () => clearTimeout(timer);
  }, [input, setParams]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">Recherche</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Recherchez par titre, genre, réalisateur ou acteur (lorsque TMDB est synchronisé).
        </p>
      </div>

      <div className="relative max-w-2xl">
        <SearchIcon className="absolute left-4 top-3.5 h-5 w-5 text-zinc-400" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ex : Matrix, Sci-Fi, Nolan, Animation..."
          className="w-full rounded-xl border border-zinc-800 bg-[#141419] pl-12 pr-4 py-3 text-base text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
        />
      </div>

      {matchedGenres.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-zinc-400">Genres correspondants :</span>
          {matchedGenres.map((g) => (
            <Link
              key={g}
              to={`/browse?genres=${encodeURIComponent(g)}`}
              className="rounded-full border border-zinc-700 bg-[#1C1C24] px-3 py-1 text-zinc-200 hover:border-[#E50914]"
            >
              {g}
            </Link>
          ))}
        </div>
      )}

      {loading ? (
        <PosterSkeleton count={12} />
      ) : !input.trim() ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-16 text-center text-sm text-zinc-400">
          Commencez à taper pour explorer le catalogue CineCluster.
        </div>
      ) : results.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-[#141419] py-16 text-center text-sm text-zinc-400">
          Aucun résultat pour « {input} ». Essayez un autre titre ou un genre.
        </div>
      ) : (
        <>
          <p className="text-xs text-zinc-400">{results.length} résultats trouvés</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {results.map((m) => (
              <PosterCard key={m.movie_id} movie={m} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
