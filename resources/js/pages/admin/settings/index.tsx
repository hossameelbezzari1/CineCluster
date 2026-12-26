import React from "react";
import { useFetch } from "@/hooks/useFetch";
import { Card, LoadingState } from "@/components/ui/Card";
import { TrainingRun } from "@/types";

interface AdminSettingsResponse {
  ml_defaults: Record<string, unknown>;
  tmdb_configured: boolean;
  active_published_model: TrainingRun | null;
}

export default function AdminSettingsPage() {
  const { data, loading } = useFetch<AdminSettingsResponse>("/admin/settings");

  if (loading || !data) return <LoadingState message="Chargement des paramètres..." />;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Paramètres ML Studio</h2>
        <p className="mt-1 text-sm text-secondary">Configuration active du pipeline Machine Learning et des intégrations.</p>
      </div>

      <Card>
        <h3 className="text-base font-semibold text-foreground mb-3">Hyperparamètres ML par défaut</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          {Object.entries(data.ml_defaults).map(([k, v]) => (
            <div key={k} className="rounded-lg border border-border bg-surface/60 p-3 flex justify-between">
              <span className="font-mono text-secondary">{k}</span>
              <strong className="font-mono text-foreground">{Array.isArray(v) ? v.join(", ") : String(v)}</strong>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="text-base font-semibold text-foreground mb-2">Intégrations & Publication</h3>
        <div className="text-xs text-secondary space-y-2">
          <p>
            API TMDB :{" "}
            <strong className={data.tmdb_configured ? "text-emerald-500" : "text-amber-500"}>
              {data.tmdb_configured ? "Configurée" : "Non configurée (mode fallback)"}
            </strong>
          </p>
          <p>
            Modèle publié sur Discover :{" "}
            <strong className="text-foreground">
              {data.active_published_model ? data.active_published_model.name : "Aucun"}
            </strong>
          </p>
        </div>
      </Card>
    </div>
  );
}
