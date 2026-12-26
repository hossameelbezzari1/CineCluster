import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Film, Star, Boxes, Activity, ArrowRight, Sparkles } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, KpiCard, LoadingState } from "@/components/ui/Card";
import { ClusterScatterPlot } from "@/components/charts/ClusterScatterPlot";
import { ClusterCard } from "@/components/clustering/ClusterCard";
import { ClusterProfile, MovieItem, ScatterPoint, TrainingRun } from "@/types";

interface DashboardResponse {
  kpis: {
    movies_count: number;
    genres_count: number;
    ratings_count: number;
    datasets_count: number;
    training_runs_count: number;
    avg_rating: number;
    avg_duration: number;
    best_silhouette: number | null;
  };
  best_run: TrainingRun | null;
  recent_runs: TrainingRun[];
  latest_clusters: ClusterProfile[];
  latest_points: ScatterPoint[];
  top_movies: MovieItem[];
}

export default function DashboardPage() {
  const { data, loading, error } = useFetch<DashboardResponse>("/dashboard");
  const [projMode, setProjMode] = useState<"tsne" | "svd">("tsne");
  const [selectedCluster, setSelectedCluster] = useState<number | null>(null);

  if (loading) return <LoadingState message="Chargement du tableau de bord..." />;
  if (error || !data) {
    return (
      <Card className="border-rose-500/40 text-rose-700 dark:text-rose-300">
        Erreur lors du chargement : {error}
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Tableau de bord CineCluster</h2>
          <p className="mt-1 text-sm text-secondary">
            Regroupement de films selon leurs genres, notes, durée et popularité (MovieLens · ML26-B18)
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/admin/recommendations"
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-600/15 px-4 py-2 text-sm font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600/25 transition"
          >
            <Sparkles className="h-4 w-4" /> Films voisins
          </Link>
          <Link
            to="/admin/clustering/create"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
          >
            Nouvel entraînement <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Films indexés"
          value={data.kpis.movies_count}
          sub={`${data.kpis.genres_count} genres · ${data.kpis.ratings_count.toLocaleString()} notes`}
          icon={<Film className="h-5 w-5" />}
          accent="amber"
        />
        <KpiCard
          label="Note moyenne"
          value={`★ ${data.kpis.avg_rating}`}
          sub={`Durée moyenne : ${data.kpis.avg_duration} min`}
          icon={<Star className="h-5 w-5" />}
          accent="sky"
        />
        <KpiCard
          label="Meilleur Silhouette"
          value={data.kpis.best_silhouette !== null ? data.kpis.best_silhouette.toFixed(4) : "—"}
          sub={data.best_run ? `${data.best_run.name}` : "Aucun modèle"}
          icon={<Activity className="h-5 w-5" />}
          accent="emerald"
        />
        <KpiCard
          label="Entraînements"
          value={data.kpis.training_runs_count}
          sub="K-Means, Agglomératif, DBSCAN"
          icon={<Boxes className="h-5 w-5" />}
          accent="purple"
        />
      </div>

      {/* Main projection + Recent runs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Carte des familles de films ({projMode.toUpperCase()})
              </h3>
              <p className="text-xs text-secondary">
                Cliquez sur un point pour ouvrir la fiche du film ou filtrez par cluster
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-border bg-surface p-1">
              {(["tsne", "svd"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setProjMode(m)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                    projMode === m
                      ? "bg-indigo-600 text-white"
                      : "text-secondary hover:text-foreground"
                  }`}
                >
                  {m.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {data.latest_points.length > 0 ? (
            <ClusterScatterPlot
              points={data.latest_points}
              mode={projMode}
              selectedCluster={selectedCluster}
              onSelectCluster={setSelectedCluster}
            />
          ) : (
            <p className="py-12 text-center text-sm text-muted-foreground">
              Aucun clustering disponible. Lancez un entraînement.
            </p>
          )}
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-foreground">Modèles récents</h3>
              <Link to="/admin/clustering" className="text-xs text-indigo-700 dark:text-indigo-400 hover:underline">
                Voir tout
              </Link>
            </div>
            <div className="space-y-2.5">
              {data.recent_runs.map((run) => (
                <Link
                  key={run.id}
                  to={`/admin/clustering/${run.id}`}
                  className="block rounded-lg border border-border bg-surface/70 p-3 hover:border-indigo-500/40 transition"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-foreground truncate">
                      {run.name}
                    </span>
                    <span className="rounded bg-muted px-2 py-0.5 text-[11px] uppercase text-indigo-700 dark:text-indigo-400 font-mono">
                      {run.algorithm}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-secondary">
                    <span>{run.n_clusters} clusters</span>
                    <span>
                      Silhouette :{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400 font-mono">
                        {run.silhouette_score !== null ? run.silhouette_score.toFixed(4) : "N/A"}
                      </strong>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <Link
            to="/admin/evaluation"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-surface py-2 text-xs font-medium text-secondary hover:border-indigo-500/40 hover:text-indigo-700 hover:dark:text-indigo-300 transition"
          >
            Comparer les modèles (Silhouette & Elbow) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      {/* Cluster Families with Examples */}
      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Familles de films détectées (avec exemples représentatifs)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.latest_clusters.map((cluster) => (
            <ClusterCard key={cluster.cluster_id} cluster={cluster} />
          ))}
        </div>
      </div>
    </div>
  );
}
