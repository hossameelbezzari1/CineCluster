import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Star,
  Clock,
  Calendar,
  Users,
  Heart,
  Bookmark,
  Play,
  Sparkles,
  Tag,
  Layers,
  X,
} from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiDelete, apiPost, apiPut, getClusterColor } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { PosterCard } from "@/components/movies/PosterCard";
import { MovieItem, NeighborMovie } from "@/types";

interface MovieDetailResponse {
  movie: MovieItem;
  user_state: {
    in_watchlist: boolean;
    is_favorite: boolean;
    user_rating: number | null;
  };
  similar_movies: NeighborMovie[];
  same_cluster_movies: MovieItem[];
}

export default function DiscoverMovieShowPage() {
  const { movieId } = useParams();
  const { user, notify } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch<MovieDetailResponse>(`/discover/movies/${movieId}`);
  const [trailerOpen, setTrailerOpen] = useState(false);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-12">
        <div className="h-96 rounded-2xl bg-[#141419] animate-pulse border border-zinc-800" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center space-y-4">
        <p className="text-zinc-400">Film introuvable.</p>
        <Link to="/browse" className="text-sm text-[#E50914] hover:underline">
          Retour au catalogue
        </Link>
      </div>
    );
  }

  const { movie, user_state, similar_movies, same_cluster_movies } = data;
  const clusterColor = getClusterColor(movie.cluster_label);

  const requireLogin = () => {
    if (!user) {
      notify("Connectez-vous pour enregistrer vos préférences", "info");
      navigate(`/login?next=/movies/${movieId}`);
      return false;
    }
    return true;
  };

  const toggleWatchlist = async () => {
    if (!requireLogin()) return;
    if (user_state.in_watchlist) {
      await apiDelete(`/user/watchlist/${movie.movie_id}`);
      notify("Retiré de Ma Liste", "info");
    } else {
      await apiPost(`/user/watchlist/${movie.movie_id}`);
      notify("Ajouté à Ma Liste", "success");
    }
    reload();
  };

  const toggleFavorite = async () => {
    if (!requireLogin()) return;
    if (user_state.is_favorite) {
      await apiDelete(`/user/favorites/${movie.movie_id}`);
      notify("Retiré des favoris", "info");
    } else {
      await apiPost(`/user/favorites/${movie.movie_id}`);
      notify("Ajouté aux favoris (utilisé pour vos recommandations)", "success");
    }
    reload();
  };

  const setPersonalRating = async (stars: number) => {
    if (!requireLogin()) return;
    await apiPut(`/user/ratings/${movie.movie_id}`, { rating: stars });
    notify(`Note personnelle enregistrée : ${stars}/5`, "success");
    reload();
  };

  return (
    <div className="pb-16">
      {/* Cinematic Backdrop Header */}
      <section className="relative -mt-16 overflow-hidden border-b border-zinc-800/80 pt-24 pb-12">
        {movie.backdrop_url ? (
          <img
            src={movie.backdrop_url}
            alt={movie.clean_title}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        ) : (
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(circle at 80% 20%, ${clusterColor}30 0%, #141419 50%, #0B0B0F 100%)`,
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0F] via-[#0B0B0F]/75 to-black/40" />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 space-y-6">
          <Link
            to="/browse"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="h-4 w-4" /> Retour au catalogue
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-8 items-start">
            {/* Poster */}
            <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#141419] shadow-2xl aspect-[2/3]">
              {movie.poster_url ? (
                <img src={movie.poster_url} alt={movie.clean_title} className="h-full w-full object-cover" />
              ) : (
                <div
                  className="flex h-full flex-col justify-between p-5"
                  style={{ background: `linear-gradient(155deg, ${clusterColor}35 0%, #141419 60%, #0B0B0F 100%)` }}
                >
                  <span className="text-xs font-mono text-zinc-400">{movie.release_year}</span>
                  <p className="text-xl font-bold text-white">{movie.clean_title}</p>
                </div>
              )}
            </div>

            {/* Metadata */}
            <div className="space-y-4">
              <div>
                <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                  {movie.clean_title}
                </h1>
                {movie.original_title && movie.original_title !== movie.clean_title && (
                  <p className="text-sm text-zinc-400 mt-0.5">Titre original : {movie.original_title}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" /> {movie.avg_rating.toFixed(2)} / 5
                  <span className="text-xs font-normal text-zinc-400">(MovieLens)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-zinc-400" /> {movie.rating_count} notes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-zinc-400" /> {movie.duration_min} min
                  <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                    {movie.runtime_source === "tmdb" ? "TMDB" : "estimée"}
                  </span>
                </span>
                {movie.release_year && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-zinc-400" /> {movie.release_year}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {movie.genres.map((g) => (
                  <Link
                    key={g}
                    to={`/browse?genres=${encodeURIComponent(g)}`}
                    className="rounded-full border border-zinc-700 bg-[#1C1C24] px-3 py-1 text-xs font-medium text-zinc-200 hover:border-[#E50914]"
                  >
                    {g}
                  </Link>
                ))}
                {movie.cluster_assignment && (
                  <Link
                    to={`/collections/${movie.cluster_assignment.cluster_label}`}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-white"
                    style={{ borderColor: `${clusterColor}88`, backgroundColor: `${clusterColor}22` }}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    {movie.cluster_assignment.cluster_label === -1
                      ? "Outlier DBSCAN (-1)"
                      : `Collection IA #${movie.cluster_assignment.cluster_label}`}
                  </Link>
                )}
              </div>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-3xl">
                {movie.overview ||
                  "Synopsis non enrichi (configurez TMDB_API_KEY dans .env et synchronisez depuis ML Studio → Intégration TMDB pour charger les synopsis, affiches, casting et bandes-annonces)."}
              </p>

              {movie.director && (
                <p className="text-xs text-zinc-400">
                  Réalisation : <strong className="text-zinc-200">{movie.director}</strong>
                </p>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {movie.trailer_key && (
                  <button
                    type="button"
                    onClick={() => setTrailerOpen(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C11119] cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-white" /> Bande-annonce
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleWatchlist}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                    user_state.in_watchlist
                      ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-300"
                      : "border-zinc-700 bg-[#141419] text-white hover:border-zinc-500"
                  }`}
                >
                  <Bookmark className="h-4 w-4" />
                  {user_state.in_watchlist ? "Dans Ma Liste" : "Ajouter à Ma Liste"}
                </button>
                <button
                  type="button"
                  onClick={toggleFavorite}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                    user_state.is_favorite
                      ? "border-[#E50914]/60 bg-[#E50914]/15 text-red-300"
                      : "border-zinc-700 bg-[#141419] text-white hover:border-zinc-500"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${user_state.is_favorite ? "fill-[#E50914] text-[#E50914]" : ""}`} />
                  {user_state.is_favorite ? "Favori" : "Aimer"}
                </button>
              </div>

              {/* Personal 1-5 Star Rating */}
              <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-zinc-400">
                <span>Votre note personnelle :</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setPersonalRating(s)}
                      className="p-0.5 cursor-pointer hover:scale-110 transition"
                      aria-label={`Noter ${s} étoiles`}
                    >
                      <Star
                        className={`h-5 w-5 ${
                          (user_state.user_rating || 0) >= s
                            ? "fill-amber-400 text-amber-400"
                            : "text-zinc-600 hover:text-amber-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                {user_state.user_rating && (
                  <span className="font-mono text-amber-400">{user_state.user_rating}/5</span>
                )}
              </div>

              {/* Tags */}
              {movie.tags && movie.tags.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <Tag className="h-3.5 w-3.5 text-zinc-500" />
                  {movie.tags.map((t) => (
                    <span key={t} className="rounded-full bg-[#1C1C24] px-2.5 py-0.5 text-[11px] text-zinc-400">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 pt-10 space-y-12">
        {/* Cast */}
        {movie.cast && movie.cast.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-white">Distribution</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
              {movie.cast.map((c, idx) => (
                <div key={idx} className="rounded-lg border border-zinc-800 bg-[#141419] p-3 text-xs">
                  <p className="font-semibold text-white truncate">{c.name}</p>
                  {c.character && <p className="text-zinc-400 truncate mt-0.5">{c.character}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Similar Movies (Cosine Similarity) */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#E50914]" /> Films similaires (Similarité Cosinus)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Score calculé par similarité cosinus sur le vecteur multi-genres & caractéristiques standardisées (distinct d'une probabilité).
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {similar_movies.map((n) => (
              <Link
                key={n.movie_id}
                to={`/movies/${n.movie_id}`}
                className="rounded-xl border border-zinc-800 bg-[#141419] p-4 hover:border-zinc-600 transition flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-semibold text-white text-sm line-clamp-2">{n.title}</h4>
                    <span className="shrink-0 rounded bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[11px] font-mono font-semibold text-emerald-400">
                      cos {n.similarity.toFixed(2)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Genres communs :{" "}
                    <span className="text-zinc-200">
                      {n.shared_genres.length > 0 ? n.shared_genres.join(", ") : "Profil numérique proche"}
                    </span>
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
                  <span className="text-amber-400">★ {n.avg_rating}</span>
                  <span>{n.same_cluster ? "Même collection IA ✓" : `Cluster #${n.cluster_label}`}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Same Cluster Movies */}
        {same_cluster_movies.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">
                Dans la même collection IA (Cluster #{movie.cluster_label})
              </h2>
              <Link
                to={`/collections/${movie.cluster_label}`}
                className="text-xs text-zinc-400 hover:text-white"
              >
                Voir toute la collection →
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
              {same_cluster_movies.slice(0, 6).map((m) => (
                <PosterCard key={m.movie_id} movie={m} />
              ))}
            </div>
          </section>
        )}
      </div>

      {trailerOpen && movie.trailer_key && (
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
              className="absolute right-3 top-3 z-10 rounded-full bg-black/70 p-2 text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <iframe
              className="aspect-video w-full"
              src={`https://www.youtube.com/embed/${movie.trailer_key}?autoplay=1`}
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
