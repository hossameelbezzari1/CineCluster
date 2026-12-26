import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { ClusterScatterPlot } from "@/components/charts/ClusterScatterPlot";
import { ClusterCard } from "@/components/clustering/ClusterCard";
import { ClusterProfile, ScatterPoint, TrainingRun } from "@/types";

interface RunDetailsResponse {
  run: TrainingRun;
  clusters: ClusterProfile[];
  points: ScatterPoint[];
}

export default function ClusteringShowPage() {
  const { runId } = useParams();
  const { data, loading } = useFetch<RunDetailsResponse>(`/clustering/${runId}`);
  const [mode, setMode] = useState<"tsne" | "svd">("tsne");
  const [selectedCluster, setSelectedCluster] = useState<number | null>(null);

  if (loading) return <LoadingState message="Chargement du clustering..." />;
  if (!data) return <Card>Expérience introuvable.</Card>;

  const { run, clusters, points } = data;
  const filteredClusters =
    selectedCluster !== null
      ? clusters.filter((c) => c.cluster_id === selectedCluster)
      : clusters;

  return (
    <div className="space-y-6">
      <Link
        to="/admin/clustering"
        className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-indigo-700 hover:dark:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux modèles
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{run.name}</h2>
            <Badge className="uppercase font-mono text-indigo-700 dark:text-indigo-400 border-indigo-500/30 bg-indigo-600/10">
              {run.algorithm}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-secondary">
            {run.n_movies} films · {run.n_clusters} clusters
            {run.noise_count > 0 ? ` · ${run.noise_count} outliers` : ""}
          </p>
        </div>

        <div className="flex gap-3 text-xs">
          <div className="rounded-lg border border-border bg-surface px-3 py-2 text-center">
            <p className="text-muted-foreground">Silhouette</p>
            <p className="font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
              {run.silhouette_score !== null ? run.silhouette_score.toFixed(4) : "N/A"}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-2 text-center">
            <p className="text-muted-foreground">Davies-Bouldin</p>
            <p className="font-mono text-sm font-bold text-sky-700 dark:text-sky-400">
              {run.davies_bouldin_score !== null ? run.davies_bouldin_score.toFixed(4) : "N/A"}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-surface px-3 py-2 text-center">
            <p className="text-muted-foreground">Calinski-Harabasz</p>
            <p className="font-mono text-sm font-bold text-purple-700 dark:text-purple-400">
              {run.calinski_harabasz_score !== null ? run.calinski_harabasz_score.toFixed(1) : "N/A"}
            </p>
          </div>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-foreground">
            Visualisation {mode.toUpperCase()} des clusters
          </h3>
          <div className="inline-flex rounded-lg border border-border bg-surface p-1">
            {(["tsne", "svd"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  mode === m ? "bg-indigo-600 text-white" : "text-secondary hover:text-foreground"
                }`}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <ClusterScatterPlot
          points={points}
          mode={mode}
          selectedCluster={selectedCluster}
          onSelectCluster={setSelectedCluster}
        />
      </Card>

      <div>
        <h3 className="text-lg font-semibold text-foreground mb-4">
          Illustration des groupes par exemples ({filteredClusters.length})
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredClusters.map((cluster) => (
            <ClusterCard key={cluster.cluster_id} cluster={cluster} />
          ))}
        </div>
      </div>
    </div>
  );
}
