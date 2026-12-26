import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Play } from "lucide-react";
import { apiPost } from "@/lib/api";
import { Card } from "@/components/ui/Card";

export default function ClusteringCreatePage() {
  const navigate = useNavigate();
  const [algorithm, setAlgorithm] = useState<"kmeans" | "agglomerative" | "dbscan">("kmeans");
  const [name, setName] = useState("");
  const [nClusters, setNClusters] = useState(6);
  const [linkage, setLinkage] = useState<"ward" | "complete" | "average">("ward");
  const [eps, setEps] = useState(1.75);
  const [minSamples, setMinSamples] = useState(4);
  const [svdComponents, setSvdComponents] = useState(10);
  const [genreWeight, setGenreWeight] = useState(1.5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost<{ run: { id: number } }>("/clustering/train", {
        name: name.trim() || undefined,
        algorithm,
        n_clusters: nClusters,
        linkage,
        eps,
        min_samples: minSamples,
        svd_components: svdComponents,
        genre_weight: genreWeight,
      });
      navigate(`/admin/clustering/${res.run.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Échec de l'entraînement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Link
        to="/admin/clustering"
        className="inline-flex items-center gap-1.5 text-sm text-secondary hover:text-indigo-700 hover:dark:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux modèles
      </Link>

      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Entraîner un modèle de clustering</h2>
        <p className="mt-1 text-sm text-secondary">
          Choisissez K-Means, Agglomératif ou DBSCAN et ajustez les hyperparamètres.
        </p>
      </div>

      {error && (
        <Card className="border-rose-500/40 text-rose-700 dark:text-rose-300 text-sm">{error}</Card>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Algorithm Picker */}
          <div>
            <label className="block text-xs font-medium text-secondary mb-2">Algorithme</label>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "kmeans", label: "K-Means", desc: "Centroïdes sphériques" },
                  { id: "agglomerative", label: "Agglomératif", desc: "Hiérarchique Ward" },
                  { id: "dbscan", label: "DBSCAN", desc: "Basé sur la densité" },
                ] as const
              ).map((opt) => (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setAlgorithm(opt.id)}
                  className={`rounded-lg border p-3 text-left transition ${
                    algorithm === opt.id
                      ? "border-indigo-500 bg-indigo-600/15 text-indigo-700 dark:text-indigo-200"
                      : "border-border bg-surface text-secondary hover:border-border"
                  }`}
                >
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="text-[11px] text-secondary mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-secondary mb-1">Nom de l'expérience (optionnel)</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`Ex: ${algorithm.toUpperCase()} — Exploration`}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </div>

          {/* Algorithm-specific hyperparameters */}
          {algorithm !== "dbscan" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex justify-between text-xs text-secondary mb-1">
                  <span>Nombre de clusters (k)</span>
                  <span className="font-mono text-indigo-700 dark:text-indigo-400">{nClusters}</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="12"
                  value={nClusters}
                  onChange={(e) => setNClusters(parseInt(e.target.value, 10))}
                  className="w-full accent-indigo-500"
                />
              </div>

              {algorithm === "agglomerative" && (
                <div>
                  <label className="block text-xs text-secondary mb-1">Linkage</label>
                  <select
                    value={linkage}
                    onChange={(e) => setLinkage(e.target.value as "ward" | "complete" | "average")}
                    className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  >
                    <option value="ward">ward</option>
                    <option value="complete">complete</option>
                    <option value="average">average</option>
                  </select>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="flex justify-between text-xs text-secondary mb-1">
                  <span>Rayon (eps)</span>
                  <span className="font-mono text-indigo-700 dark:text-indigo-400">{eps.toFixed(2)}</span>
                </label>
                <input
                  type="range"
                  min="0.5"
                  max="3.5"
                  step="0.05"
                  value={eps}
                  onChange={(e) => setEps(parseFloat(e.target.value))}
                  className="w-full accent-indigo-500"
                />
              </div>
              <div>
                <label className="flex justify-between text-xs text-secondary mb-1">
                  <span>Min Samples</span>
                  <span className="font-mono text-sky-700 dark:text-sky-400">{minSamples}</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="15"
                  value={minSamples}
                  onChange={(e) => setMinSamples(parseInt(e.target.value, 10))}
                  className="w-full accent-sky-500"
                />
              </div>
            </div>
          )}

          {/* Shared Pipeline Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-border pt-4">
            <div>
              <label className="flex justify-between text-xs text-secondary mb-1">
                <span>Composantes SVD</span>
                <span className="font-mono text-foreground">{svdComponents}</span>
              </label>
              <input
                type="range"
                min="2"
                max="18"
                value={svdComponents}
                onChange={(e) => setSvdComponents(parseInt(e.target.value, 10))}
                className="w-full accent-indigo-500"
              />
            </div>
            <div>
              <label className="flex justify-between text-xs text-secondary mb-1">
                <span>Poids des genres</span>
                <span className="font-mono text-foreground">{genreWeight.toFixed(1)}x</span>
              </label>
              <input
                type="range"
                min="0.5"
                max="3.0"
                step="0.1"
                value={genreWeight}
                onChange={(e) => setGenreWeight(parseFloat(e.target.value))}
                className="w-full accent-indigo-500"
              />
            </div>
          </div>

          <button
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 transition"
          >
            <Play className="h-4 w-4" />
            {loading ? "Entraînement SVD + t-SNE + Clustering..." : "Lancer l'entraînement"}
          </button>
        </form>
      </Card>
    </div>
  );
}
