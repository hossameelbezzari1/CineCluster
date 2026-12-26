import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Rocket, CheckCircle2, Eye, XCircle } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiPost } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { TrainingRun } from "@/types";

interface ModelsResponse {
  active_run_id: number | null;
  active_run: TrainingRun | null;
  models: TrainingRun[];
  publish_history: {
    id: number;
    training_run_id: number;
    run_name: string;
    published_at: string;
    is_active: boolean;
  }[];
}

export default function AdminModelsPage() {
  const { notify } = useAuth();
  const { data, loading, reload } = useFetch<ModelsResponse>("/admin/models");
  const [busyId, setBusyId] = useState<number | null>(null);

  if (loading || !data) return <LoadingState message="Chargement des modèles entraînés..." />;

  const handlePublish = async (runId: number) => {
    setBusyId(runId);
    try {
      await apiPost(`/admin/models/${runId}/publish`);
      notify("Modèle publié sur la plateforme Discover", "success");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Erreur de publication", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleUnpublish = async () => {
    setBusyId(-1);
    try {
      await apiPost("/admin/models/unpublish");
      notify("Modèle dépublié", "info");
      reload();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Publication des Modèles</h2>
          <p className="mt-1 text-sm text-secondary">
            Seul le modèle publié alimente les collections IA de la plateforme publique Discover.
          </p>
        </div>
        {data.active_run && (
          <button
            type="button"
            disabled={busyId === -1}
            onClick={handleUnpublish}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
          >
            <XCircle className="h-4 w-4" /> Dépublier le modèle actif
          </button>
        )}
      </div>

      {data.active_run && (
        <Card className="border-emerald-500/40 bg-emerald-500/5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-500" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Actuellement publié sur Discover
              </p>
              <p className="text-lg font-bold text-foreground">{data.active_run.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span>
              Algo : <strong className="uppercase font-mono">{data.active_run.algorithm}</strong>
            </span>
            <span>
              Clusters : <strong>{data.active_run.n_clusters}</strong>
            </span>
            <span>
              Silhouette :{" "}
              <strong className="font-mono text-emerald-600 dark:text-emerald-400">
                {data.active_run.silhouette_score?.toFixed(4) ?? "N/A"}
              </strong>
            </span>
          </div>
        </Card>
      )}

      <Card>
        <h3 className="text-base font-semibold text-foreground mb-4">Modèles disponibles</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-secondary">
              <tr>
                <th className="py-2 pr-4">Modèle</th>
                <th className="py-2 pr-4">Algorithme</th>
                <th className="py-2 pr-4">Clusters</th>
                <th className="py-2 pr-4">Silhouette</th>
                <th className="py-2 pr-4">Statut</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {data.models.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 pr-4 font-medium text-foreground">{m.name}</td>
                  <td className="py-3 pr-4">
                    <Badge className="uppercase font-mono">{m.algorithm}</Badge>
                  </td>
                  <td className="py-3 pr-4 text-secondary">
                    {m.n_clusters}
                    {m.noise_count > 0 ? ` (+${m.noise_count} bruit)` : ""}
                  </td>
                  <td className="py-3 pr-4 font-mono text-emerald-600 dark:text-emerald-400 font-semibold">
                    {m.silhouette_score !== null ? m.silhouette_score.toFixed(4) : "—"}
                  </td>
                  <td className="py-3 pr-4">
                    {m.is_published ? (
                      <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                        Publié
                      </Badge>
                    ) : (
                      <Badge>Brouillon</Badge>
                    )}
                  </td>
                  <td className="py-3 text-right space-x-2">
                    <Link
                      to={`/admin/clustering/${m.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-secondary hover:text-foreground"
                    >
                      <Eye className="h-3.5 w-3.5" /> Voir
                    </Link>
                    {!m.is_published && (
                      <button
                        type="button"
                        disabled={busyId === m.id}
                        onClick={() => handlePublish(m.id)}
                        className="inline-flex items-center gap-1 rounded-md bg-[#E50914] px-3 py-1 font-semibold text-white hover:bg-[#C11119] disabled:opacity-50 cursor-pointer"
                      >
                        <Rocket className="h-3.5 w-3.5" /> Publier
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
