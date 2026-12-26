import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Play,
  Plus,
  Check,
  Sparkles,
  Star,
  Clock,
  Calendar,
  Info,
  Layers,
  X,
} from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiPost, getClusterColor } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { MovieCarousel } from "@/components/movies/MovieCarousel";
import { PosterSkeleton } from "@/components/movies/PosterCard";
import { AICollection, MovieItem, TrainingRun } from "@/types";

interface DiscoverHomeData {
  hero: MovieItem | null;
  published_model: TrainingRun | null;
  sections: {
    popular: MovieItem[];
    top_rated: MovieItem[];
    recent: MovieItem[];
    hidden_gems: MovieItem[];
    my_list: MovieItem[];
    continue_exploring: MovieItem[];
  };
  collections: AICollection[];
  recommended_for_you: {
    mode: string;
    message?: string;
    recommendations: MovieItem[];
  };
}

export default function DiscoverHomePage() {
  const { user, notify } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch<DiscoverHomeData>("/discover/home");
  const [inList, setInList] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 space-y-10">
        <div className="h-[420px] rounded-2xl bg-[#141419] animate-pulse border border-zinc-800" />
        <PosterSkeleton count={6} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="text-red-400 text-sm">Erreur de chargement : {error}</p>
      </div>
    );
  }

  const hero = data.hero;

  const handleAddHeroToList = async () => {
    if (!hero) return;
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      await apiPost(`/user/watchlist/${hero.movie_id}`);
      setInList(true);
      notify(`« ${hero.clean_title} » ajouté à Ma Liste`, "success");
      reload();
    } catch (e) {
      notify(e instanceof Error ? e.message : "Erreur", "error");
    }
  };

  return (
    <div className="pb-12">
      {/* Hero Banner */}
      {hero && (
        <section className="relative -mt-16 min-h-[520px] sm:min-h-[580px] flex items-end overflow-hidden border-b border-zinc-800/80">
          {hero.backdrop_url ? (
            <img
              src={hero.backdrop_url}
              alt={hero.clean_title}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 75% 25%, ${getClusterColor(hero.cluster_label)}35 0%, #141419 45%, #0B0B0F 100%)`,
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/65 to-black/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0F] via-[#0B0B0F]/60 to-transparent" />

          <div className="relative z-10 mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 pb-14 pt-28">
            <div className="max-w-2xl space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700/80 bg-black/60 px-3 py-1 text-xs font-medium text-zinc-200 backdrop-blur-sm">
                <Sparkles className="h-3.5 w-3.5 text-[#E50914]" />
                {data.published_model
                  ? `Modèle IA publié : ${data.published_model.name}`
                  : "Découverte Cinéma IA"}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.08]">
                {hero.clean_title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" /> {hero.avg_rating.toFixed(2)} / 5
                </span>
                {hero.release_year && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-4 w-4 text-zinc-400" /> {hero.release_year}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4 text-zinc-400" /> {hero.duration_min} min
                </span>
                <span className="text-zinc-400">{hero.genres.join(" · ")}</span>
              </div>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed line-clamp-3">
                {hero.overview ||
                  `Film incontournable du catalogue MovieLens classé dans ${
                    hero.cluster_label !== null && hero.cluster_label !== undefined
                      ? `la collection IA #${hero.cluster_label}`
                      : "notre sélection"
                  }, évalué par ${hero.rating_count} spectateurs.`}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/movies/${hero.movie_id}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C11119] transition cursor-pointer"
                >
                  <Info className="h-4 w-4" /> Découvrir
                </Link>

                {hero.trailer_key && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-black hover:bg-zinc-200 transition cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-black" /> Bande-annonce
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleAddHeroToList}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-[#141419]/90 px-4 py-2.5 text-sm font-medium text-white hover:border-zinc-500 transition cursor-pointer"
                >
                  {inList ? <Check className="h-4 w-4 text-emerald-400" /> : <Plus className="h-4 w-4" />}
                  {inList ? "Dans Ma Liste" : "Ma Liste"}
                </button>

                <Link
                  to={`/recommendations?title=${encodeURIComponent(hero.clean_title)}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-black/50 px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-zinc-500 hover:text-white transition cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#E50914]" /> Films similaires
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Content Sections */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-10 space-y-12">
        {/* Personalized For You */}
        {user && data.recommended_for_you.recommendations.length > 0 && (
          <MovieCarousel
            title="Recommandé pour vous"
            subtitle={data.recommended_for_you.message}
            movies={data.recommended_for_you.recommendations}
            seeAllTo="/recommendations"
            showSimilarity={data.recommended_for_you.mode === "personalized_vector"}
          />
        )}

        {/* My List */}
        {data.sections.my_list.length > 0 && (
          <MovieCarousel
            title="Ma Liste"
            subtitle="Vos films sauvegardés à découvrir"
            movies={data.sections.my_list}
            seeAllTo="/my-list"
          />
        )}

        {/* Continue Exploring */}
        {data.sections.continue_exploring.length > 0 && (
          <MovieCarousel
            title="Continuer l'exploration"
            subtitle="Fiches films consultées récemment"
            movies={data.sections.continue_exploring}
            seeAllTo="/history"
          />
        )}

        {/* AI-Generated Collections */}
        {data.collections.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2">
                  <Layers className="h-5 w-5 text-[#E50914]" /> Collections générées par IA
                </h3>
                <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                  Familles issues du modèle publié ({data.published_model?.name})
                </p>
              </div>
              <Link
                to="/collections"
                className="text-xs font-medium text-zinc-400 hover:text-white transition"
              >
                Voir toutes les collections →
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.collections.slice(0, 6).map((col) => {
                const color = getClusterColor(col.cluster_id);
                return (
                  <Link
                    key={col.cluster_id}
                    to={`/collections/${col.cluster_id}`}
                    className="group relative overflow-hidden rounded-xl border border-zinc-800 bg-[#141419] p-5 hover:border-zinc-600 transition cursor-pointer"
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: color }}
                    />
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                          Cluster #{col.cluster_id}
                        </span>
                        <h4 className="mt-0.5 text-base font-bold text-white group-hover:text-[#E50914] transition">
                          {col.name}
                        </h4>
                      </div>
                      <span className="rounded-md bg-[#1C1C24] px-2.5 py-1 text-xs font-semibold text-zinc-200">
                        {col.size} films
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-zinc-400 line-clamp-2">{col.description}</p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {col.dominant_genres.slice(0, 3).map((g) => (
                        <span
                          key={g.genre}
                          className="rounded bg-[#1C1C24] border border-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300"
                        >
                          {g.genre} ({g.share}%)
                        </span>
                      ))}
                    </div>

                    <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
                      <span className="text-amber-400 font-medium">★ {col.avg_rating}</span>
                      <span>~{col.avg_duration} min · {col.avg_year}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <MovieCarousel
          title="Films populaires"
          subtitle="Les plus évalués sur MovieLens"
          movies={data.sections.popular}
          seeAllTo="/browse?sort_by=rating_count"
        />

        <MovieCarousel
          title="Les mieux notés"
          subtitle="Notes moyennes MovieLens les plus élevées"
          movies={data.sections.top_rated}
          seeAllTo="/browse?sort_by=avg_rating"
        />

        <MovieCarousel
          title="Sorties récentes du catalogue"
          movies={data.sections.recent}
          seeAllTo="/browse?sort_by=release_year"
        />

        <MovieCarousel
          title="Pépites cachées"
          subtitle="Très bien notés avec une audience plus confidentielle"
          movies={data.sections.hidden_gems}
          seeAllTo="/browse?rating_min=4.0"
        />
      </div>

      {/* Trailer Modal */}
      {trailerOpen && hero?.trailer_key && (
        <div
          className="fixed inset-0 z-[100] grid place-items-center bg-black/85 p-4"
          onClick={() => setTrailerOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-xl border border-zinc-800 bg-black"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTrailerOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-2 text-white hover:bg-zinc-800 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <iframe
              className="aspect-video w-full"
              src={`https://www.youtube.com/embed/${hero.trailer_key}?autoplay=1`}
              title="Trailer"
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
}
