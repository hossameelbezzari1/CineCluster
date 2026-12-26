import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Search, Star, Clock, Users } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { getClusterColor } from "@/lib/api";
import { PosterCard, PosterSkeleton } from "@/components/movies/PosterCard";
import { AICollection, MovieItem } from "@/types";

interface CollectionShowResponse {
  collection: AICollection;
  movies: MovieItem[];
  related_collections: AICollection[];
}

export default function DiscoverCollectionShowPage() {
  const { clusterId } = useParams();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("rating_count");

  const { data, loading } = useFetch<CollectionShowResponse>(`/discover/collections/${clusterId}`, {
    search,
    sort_by: sortBy,
    sort_dir: sortBy === "title" ? "asc" : "desc",
  });

  if (loading && !data) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10">
        <PosterSkeleton count={12} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-zinc-400">
        Collection introuvable.
      </div>
    );
  }

  const { collection, movies, related_collections } = data;
  const color = getClusterColor(collection.cluster_id);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 space-y-8">
      <Link to="/collections" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Toutes les collections IA
      </Link>

      {/* Banner */}
      <div
        className="rounded-2xl border border-zinc-800 p-6 sm:p-8 space-y-4"
        style={{ background: `linear-gradient(135deg, ${color}25 0%, #141419 55%, #0B0B0F 100%)` }}
      >
        <span className="inline-block rounded bg-black/50 px-2.5 py-0.5 text-xs font-mono text-zinc-300">
          {collection.cluster_id === -1 ? "BRUIT DBSCAN (-1)" : `COLLECTION IA · CLUSTER #${collection.cluster_id}`}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white">{collection.name}</h1>
        <p className="max-w-3xl text-sm text-zinc-300 leading-relaxed">{collection.description}</p>

        {collection.dominant_genres && (
          <div className="flex flex-wrap gap-2">
            {collection.dominant_genres.map((g) => (
              <span key={g.genre} className="rounded-full border border-zinc-700 bg-black/40 px-3 py-1 text-xs text-zinc-200">
                {g.genre} ({g.share}%)
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-6 pt-2 text-xs text-zinc-300">
          <span><strong>{collection.size}</strong> films</span>
          {collection.avg_rating !== undefined && (
            <span className="inline-flex items-center gap-1 text-amber-400">
              <Star className="h-3.5 w-3.5 fill-amber-400" /> Moy. {collection.avg_rating}
            </span>
          )}
          {collection.avg_duration !== undefined && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> ~{collection.avg_duration} min
            </span>
          )}
          {collection.avg_popularity !== undefined && (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" /> {collection.avg_popularity} notes/film
            </span>
          )}
        </div>
      </div>

      {/* Search & Sort inside collection */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher dans cette collection..."
            className="w-full rounded-lg border border-zinc-800 bg-[#141419] pl-9 pr-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:outline-none"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-lg border border-zinc-800 bg-[#141419] px-3 py-2 text-sm text-white"
        >
          <option value="rating_count">Popularité</option>
          <option value="avg_rating">Meilleures notes</option>
          <option value="release_year">Année</option>
          <option value="title">Titre (A-Z)</option>
        </select>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {movies.map((m) => (
          <PosterCard key={m.movie_id} movie={m} />
        ))}
      </div>

      {related_collections.length > 0 && (
        <section className="pt-6 border-t border-zinc-800 space-y-4">
          <h2 className="text-lg font-bold text-white">Autres collections IA à explorer</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related_collections.map((rc) => (
              <Link
                key={rc.cluster_id}
                to={`/collections/${rc.cluster_id}`}
                className="rounded-xl border border-zinc-800 bg-[#141419] p-4 hover:border-zinc-600 transition"
              >
                <p className="text-xs font-mono text-zinc-500">CLUSTER #{rc.cluster_id}</p>
                <p className="font-bold text-white mt-0.5">{rc.name}</p>
                <p className="text-xs text-zinc-400 mt-1">{rc.size} films · ★ {rc.avg_rating}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
