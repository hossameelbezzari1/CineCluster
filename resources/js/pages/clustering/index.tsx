import React from "react";
import { Link } from "react-router-dom";
import { Plus, Trash2, Eye } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiDelete } from "@/lib/api";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { TrainingRun } from "@/types";

export default function ClusteringIndexPage() {
  const { data, loading, reload } = useFetch<{ runs: TrainingRun[] }>("/clustering");

  const handleDelete = async (id: number) => {
    await apiDelete(`/clustering/${id}`);
    reload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Modèles de Clustering</h2>
          <p className="mt-1 text-sm text-secondary">
            Historique des entraînements K-Means, Agglomératif et DBSCAN sur l'espace SVD des films.
          </p>
        </div>
        <Link
          to="/admin/clustering/create"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
        >
          <Plus className="h-4 w-4" /> Entraîner un modèle
        </Link>
      </div>

      {loading ? (
        <LoadingState message="Chargement des modèles..." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.runs.map((run) => (
            <Card key={run.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-foreground">{run.name}</h3>
                  <Badge className="uppercase font-mono text-indigo-700 dark:text-indigo-400 border-indigo-500/30 bg-indigo-600/10">
                    {run.algorithm}
                  </Badge>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-surface p-2.5 border border-border/70">
                    <p className="text-muted-foreground">Silhouette</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      {run.silhouette_score !== null ? run.silhouette_score.toFixed(4) : "N/A"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface p-2.5 border border-border/70">
                    <p className="text-muted-foreground">Clusters</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-foreground">
                      {run.n_clusters}
                      {run.noise_count > 0 && (
                        <span className="text-xs font-normal text-secondary">
                          {" "}
                          (+{run.noise_count} bruit)
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
                <Link
                  to={`/admin/clustering/${run.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:text-indigo-700 hover:dark:text-indigo-300"
                >
                  <Eye className="h-3.5 w-3.5" /> Explorer les familles
                </Link>
                <button
                  onClick={() => handleDelete(run.id)}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-rose-700 hover:dark:text-rose-400 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Supprimer
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
