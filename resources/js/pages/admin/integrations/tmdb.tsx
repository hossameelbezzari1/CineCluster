import React, { useState } from "react";
import { CloudDownload, CheckCircle2, AlertTriangle, RefreshCw } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiPost } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, KpiCard, Badge, LoadingState } from "@/components/ui/Card";
import { TMDBStatusResponse } from "@/types";

export default function AdminTMDBPage() {
  const { notify } = useAuth();
  const { data, loading, reload } = useFetch<TMDBStatusResponse>("/admin/integrations/tmdb/status");
  const [limit, setLimit] = useState(40);
  const [syncing, setSyncing] = useState(false);

  if (loading || !data) return <LoadingState message="Chargement du statut TMDB..." />;

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await apiPost<{ status: string; processed_items?: number; failed_items?: number; message?: string }>(
        "/admin/integrations/tmdb/sync",
        { limit, only_missing: true }
      );
      if (res.status === "not_configured") {
        notify(res.message || "TMDB_API_KEY non configuré", "info");
      } else {
        notify(
          `Synchronisation terminée : ${res.processed_items ?? 0} films enrichis (${res.failed_items ?? 0} échecs)`,
          "success"
        );
      }
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Erreur de synchronisation", "error");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Intégration TMDB</h2>
          <p className="mt-1 text-sm text-secondary">
            Enrichissement des affiches, backdrops, synopsis, casting, bandes-annonces et durées réelles via <code>links.csv</code>.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={limit}
            onChange={(e) => setLimit(parseInt(e.target.value, 10))}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-foreground"
          >
            <option value={20}>Lot : 20 films</option>
            <option value={40}>Lot : 40 films</option>
            <option value={100}>Lot : 100 films</option>
          </select>
          <button
            type="button"
            disabled={syncing || !data.configured}
            onClick={handleSync}
            className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C11119] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Synchronisation..." : "Synchroniser maintenant"}
          </button>
        </div>
      </div>

      {/* Config status banner */}
      <Card
        className={
          data.configured
            ? "border-emerald-500/30 bg-emerald-500/5"
            : "border-amber-500/30 bg-amber-500/5"
        }
      >
        <div className="flex items-center gap-3">
          {data.configured ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-foreground">
              {data.configured
                ? "Clé API TMDB configurée côté serveur (.env)"
                : "Clé API TMDB non configurée (mode fallback actif)"}
            </p>
            <p className="text-secondary mt-0.5">
              {data.configured
                ? "Vous pouvez lancer des synchronisations par lot. Les notes MovieLens restent intactes."
                : "Ajoutez TMDB_API_KEY=... dans votre fichier .env puis redémarrez FastAPI pour activer les affiches et durées réelles TMDB."}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Couverture Affiches" value={`${data.coverage_pct}%`} sub={`${data.with_poster} / ${data.total_movies} films`} icon={<CloudDownload className="h-5 w-5" />} accent="emerald" />
        <KpiCard label="Durées réelles TMDB" value={data.with_real_runtime} sub={`${data.missing_durations} estimées`} accent="sky" />
        <KpiCard label="Affiches manquantes" value={data.missing_posters} sub={`${data.movies_with_tmdb_id} avec tmdbId`} accent="amber" />
        <KpiCard label="Fiches synchronisées" value={data.synced_count} sub={`${data.with_backdrop} backdrops`} accent="purple" />
      </div>

      <Card>
        <h3 className="text-base font-semibold text-foreground mb-4">Historique des synchronisations</h3>
        {data.sync_history.length === 0 ? (
          <p className="text-xs text-secondary">Aucune synchronisation exécutée pour le moment.</p>
        ) : (
          <div className="space-y-2">
            {data.sync_history.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface/60 p-3 text-xs">
                <div className="flex items-center gap-2">
                  <Badge>{s.status}</Badge>
                  <span className="text-secondary">{new Date(s.started_at).toLocaleString()}</span>
                </div>
                <div className="font-mono text-secondary">
                  Traités : <strong className="text-emerald-500">{s.processed_items}</strong> / {s.total_items} · Échecs :{" "}
                  <strong className="text-rose-500">{s.failed_items}</strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
