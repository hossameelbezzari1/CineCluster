import React from "react";
import { Link } from "react-router-dom";
import { Trophy } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { HorizontalBarChart } from "@/components/charts/BarChart";
import { ClusterCard } from "@/components/clustering/ClusterCard";
import { ClusterProfile, TrainingRun } from "@/types";

interface EvaluationResponse {
  runs: TrainingRun[];
  best_run: TrainingRun | null;
  elbow_curve: { k: number; inertia: number; silhouette: number }[];
  best_run_clusters: ClusterProfile[];
}

export default function EvaluationPage() {
  const { data, loading } = useFetch<EvaluationResponse>("/evaluation");

  if (loading || !data) return <LoadingState message="Calcul des métriques d'évaluation..." />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Évaluation & Cohérence Qualitative</h2>
        <p className="mt-1 text-sm text-secondary">
          Comparaison quantitative (Silhouette, Davies-Bouldin, Calinski-Harabasz, méthode du coude) et analyse qualitative des familles.
        </p>
      </div>

      {data.best_run && (
        <Card className="border-emerald-500/30 bg-emerald-500/5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-500/20 p-2.5 text-emerald-700 dark:text-emerald-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
                Meilleur modèle (Score Silhouette)
              </p>
              <p className="text-lg font-bold text-foreground">{data.best_run.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-secondary">Silhouette</p>
              <p className="font-mono text-xl font-bold text-emerald-700 dark:text-emerald-400">
                {data.best_run.silhouette_score?.toFixed(4)}
              </p>
            </div>
            <Link
              to={`/admin/clustering/${data.best_run.id}`}
              className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-400"
            >
              Inspecter
            </Link>
          </div>
        </Card>
      )}

      {/* Comparison Table */}
      <Card>
        <h3 className="text-base font-semibold text-foreground mb-4">
          Comparaison des algorithmes (K-Means vs Agglomératif vs DBSCAN)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-secondary">
              <tr>
                <th className="py-2 pr-4">Modèle</th>
                <th className="py-2 pr-4">Algorithme</th>
                <th className="py-2 pr-4">Clusters</th>
                <th className="py-2 pr-4">Silhouette ↑</th>
                <th className="py-2 pr-4">Davies-Bouldin ↓</th>
                <th className="py-2">Calinski-Harabasz ↑</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.runs.map((run) => (
                <tr key={run.id} className="hover:bg-muted/40">
                  <td className="py-2.5 pr-4">
                    <Link
                      to={`/admin/clustering/${run.id}`}
                      className="font-medium text-indigo-700 dark:text-indigo-300 hover:underline"
                    >
                      {run.name}
                    </Link>
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge className="uppercase font-mono">{run.algorithm}</Badge>
                  </td>
                  <td className="py-2.5 pr-4 text-secondary">
                    {run.n_clusters}
                    {run.noise_count > 0 ? ` (+${run.noise_count} bruit)` : ""}
                  </td>
                  <td className="py-2.5 pr-4 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    {run.silhouette_score !== null ? run.silhouette_score.toFixed(4) : "—"}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-sky-700 dark:text-sky-400">
                    {run.davies_bouldin_score !== null ? run.davies_bouldin_score.toFixed(4) : "—"}
                  </td>
                  <td className="py-2.5 font-mono text-purple-700 dark:text-purple-400">
                    {run.calinski_harabasz_score !== null ? run.calinski_harabasz_score.toFixed(1) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* K-Means Elbow & Silhouette Sweep */}
      {data.elbow_curve.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <h3 className="text-base font-semibold text-foreground mb-4">
              Score Silhouette par nombre de clusters (K-Means, k=2..10)
            </h3>
            <HorizontalBarChart
              maxValue={Math.max(...data.elbow_curve.map((e) => e.silhouette), 0.5)}
              items={data.elbow_curve.map((e) => ({
                label: `k = ${e.k}`,
                value: e.silhouette,
                color: "#10b981",
              }))}
            />
          </Card>

          <Card>
            <h3 className="text-base font-semibold text-foreground mb-4">
              Inertie K-Means (Méthode du coude / Elbow)
            </h3>
            <HorizontalBarChart
              items={data.elbow_curve.map((e) => ({
                label: `k = ${e.k}`,
                value: e.inertia,
                color: "#f59e0b",
              }))}
            />
          </Card>
        </div>
      )}

      {/* Qualitative Coherence */}
      {data.best_run_clusters.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Cohérence qualitative du meilleur modèle
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.best_run_clusters.map((c) => (
              <ClusterCard key={c.cluster_id} cluster={c} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
