import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { MovieItem } from "@/types";
import { PosterCard } from "./PosterCard";

interface MovieCarouselProps {
  title: string;
  subtitle?: string;
  movies: MovieItem[];
  seeAllTo?: string;
  showSimilarity?: boolean;
}

export function MovieCarousel({
  title,
  subtitle,
  movies,
  seeAllTo,
  showSimilarity = false,
}: MovieCarouselProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  if (!movies || movies.length === 0) return null;

  const scrollBy = (offset: number) => {
    scrollerRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white">{title}</h3>
          {subtitle && <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {seeAllTo && (
            <Link
              to={seeAllTo}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-white transition cursor-pointer mr-2"
            >
              Tout voir <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            aria-label="Défiler à gauche"
            onClick={() => scrollBy(-540)}
            className="grid h-8 w-8 place-items-center rounded-full border border-zinc-800 bg-[#141419] text-zinc-300 hover:border-zinc-600 hover:text-white transition cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Défiler à droite"
            onClick={() => scrollBy(540)}
            className="grid h-8 w-8 place-items-center rounded-full border border-zinc-800 bg-[#141419] text-zinc-300 hover:border-zinc-600 hover:text-white transition cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3.5 overflow-x-auto pb-2 scrollbar-hide scroll-smooth"
      >
        {movies.map((m) => (
          <PosterCard
            key={m.movie_id}
            movie={m}
            compact
            subtitle={m.reason || undefined}
            similarityPct={showSimilarity ? m.similarity_pct : undefined}
          />
        ))}
      </div>
    </section>
  );
}
