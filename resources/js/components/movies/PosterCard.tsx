import React from "react";
import { Link } from "react-router-dom";
import { Star, Film, Clock } from "lucide-react";
import { MovieItem } from "@/types";
import { getClusterColor } from "@/lib/api";

interface PosterCardProps {
  movie: MovieItem;
  subtitle?: string;
  similarityPct?: number | null;
  compact?: boolean;
}

export function PosterCard({ movie, subtitle, similarityPct, compact = false }: PosterCardProps) {
  const accent = getClusterColor(movie.cluster_label);

  return (
    <Link
      to={`/movies/${movie.movie_id}`}
      className={`group relative flex flex-col overflow-hidden rounded-lg border border-zinc-800/80 bg-[#141419] transition-all duration-200 hover:-translate-y-1 hover:border-zinc-600 hover:shadow-2xl hover:shadow-black/60 cursor-pointer ${
        compact ? "w-[170px] sm:w-[195px] shrink-0" : "w-full"
      }`}
    >
      {/* Poster Container (2:3 aspect ratio) */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#1C1C24]">
        {movie.poster_url ? (
          <img
            src={movie.poster_url}
            alt={movie.clean_title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col justify-between p-4"
            style={{
              background: `linear-gradient(155deg, ${accent}30 0%, #141419 58%, #0b0b0f 100%)`,
            }}
          >
            <div className="flex items-center justify-between">
              <span className="rounded bg-black/50 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-zinc-300">
                {movie.release_year || "N/A"}
              </span>
              <Film className="h-4 w-4 text-zinc-500" />
            </div>

            <div>
              <p className="text-base font-bold leading-snug text-white line-clamp-3 group-hover:text-[#E50914] transition-colors">
                {movie.clean_title}
              </p>
              <p className="mt-1.5 text-[11px] text-zinc-400 line-clamp-1">
                {movie.genres.slice(0, 2).join(" · ")}
              </p>
            </div>
          </div>
        )}

        {/* Top-left rating badge */}
        <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-amber-400 backdrop-blur-sm">
          <Star className="h-3 w-3 fill-amber-400" />
          {movie.avg_rating.toFixed(1)}
        </div>

        {/* Top-right similarity or cluster badge */}
        {similarityPct !== undefined && similarityPct !== null ? (
          <div className="absolute right-2 top-2 rounded bg-emerald-500/90 px-1.5 py-0.5 text-[10px] font-mono font-bold text-black">
            {similarityPct}% cos
          </div>
        ) : movie.cluster_label !== undefined && movie.cluster_label !== null ? (
          <div
            className="absolute right-2 top-2 rounded px-1.5 py-0.5 text-[10px] font-mono font-semibold text-white bg-black/75 backdrop-blur-sm border"
            style={{ borderColor: `${accent}88` }}
          >
            {movie.cluster_label === -1 ? "Outlier" : `C#${movie.cluster_label}`}
          </div>
        ) : null}

        {/* Bottom gradient fade */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#141419] to-transparent" />
      </div>

      {/* Info Footer */}
      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <h4 className="text-sm font-semibold text-white line-clamp-1 group-hover:text-[#E50914] transition-colors">
            {movie.clean_title}
          </h4>
          <p className="mt-0.5 text-xs text-zinc-400 line-clamp-1">
            {subtitle || movie.genres.slice(0, 3).join(" · ")}
          </p>
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500">
          <span>{movie.release_year || "—"}</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {movie.duration_min}m
          </span>
        </div>
      </div>
    </Link>
  );
}

export function PosterSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-lg border border-zinc-800 bg-[#141419] animate-pulse">
          <div className="aspect-[2/3] bg-zinc-800/70" />
          <div className="p-3 space-y-2">
            <div className="h-3.5 w-3/4 rounded bg-zinc-800" />
            <div className="h-2.5 w-1/2 rounded bg-zinc-800/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
