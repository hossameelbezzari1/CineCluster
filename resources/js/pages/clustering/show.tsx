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
        to="/clustering"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-amber-400"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux modèles
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold text-white">{run.name}</h2>
            <Badge className="uppercase font-mono text-amber-400 border-amber-500/30 bg-amber-500/10">
              {run.algorithm}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            {run.n_movies} films · {run.n_clusters} clusters
            {run.noise_count > 0 ? ` · ${run.noise_count} outliers` : ""}
          </p>
        </div>

        <div className="flex gap-3 text-xs">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-center">
            <p className="text-zinc-500">Silhouette</p>
            <p className="font-mono text-sm font-bold text-emerald-400">
              {run.silhouette_score !== null ? run.silhouette_score.toFixed(4) : "N/A"}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-center">
            <p className="text-zinc-500">Davies-Bouldin</p>
            <p className="font-mono text-sm font-bold text-sky-400">
              {run.davies_bouldin_score !== null ? run.davies_bouldin_score.toFixed(4) : "N/A"}
            </p>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-center">
            <p className="text-zinc-500">Calinski-Harabasz</p>
            <p className="font-mono text-sm font-bold text-purple-400">
              {run.calinski_harabasz_score !== null ? run.calinski_harabasz_score.toFixed(1) : "N/A"}
            </p>
          </div>
        </div>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-white">
            Visualisation {mode.toUpperCase()} des clusters
          </h3>
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
            {(["tsne", "svd"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  mode === m ? "bg-amber-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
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
        <h3 className="text-lg font-semibold text-white mb-4">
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
