import React, { useState } from "react";
import { useFetch } from "@/hooks/useFetch";
import { Card, LoadingState } from "@/components/ui/Card";
import { ClusterScatterPlot } from "@/components/charts/ClusterScatterPlot";
import { HorizontalBarChart } from "@/components/charts/BarChart";
import { ScatterPoint } from "@/types";

interface ReductionResponse {
  status: string;
  n_movies: number;
  original_dimensions: number;
  svd: {
    n_components: number;
    explained_variance_ratio: number[];
    cumulative_variance: number[];
    total_explained_variance: number;
  };
  tsne: {
    perplexity_used: number;
    kl_divergence: number;
  };
  points: ScatterPoint[];
}

export default function ReductionPage() {
  const [nComponents, setNComponents] = useState(10);
  const [perplexity, setPerplexity] = useState(30);
  const [mode, setMode] = useState<"tsne" | "svd">("tsne");
  const [selectedCluster, setSelectedCluster] = useState<number | null>(null);

  const { data, loading } = useFetch<ReductionResponse>("/reduction", {
    n_components: nComponents,
    perplexity,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Réduction de dimension (SVD & t-SNE)</h2>
        <p className="mt-1 text-sm text-secondary">
          Projection linéaire par TruncatedSVD puis projection non-linéaire t-SNE pour visualiser les familles de films.
        </p>
      </div>

      {/* Controls */}
      <Card className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
        <div>
          <label className="flex justify-between text-xs text-secondary mb-2">
            <span>Composantes SVD</span>
            <span className="font-mono text-indigo-700 dark:text-indigo-400">{nComponents}</span>
          </label>
          <input
            type="range"
            min="2"
            max="18"
            value={nComponents}
            onChange={(e) => setNComponents(parseInt(e.target.value, 10))}
            className="w-full accent-indigo-500"
          />
        </div>
        <div>
          <label className="flex justify-between text-xs text-secondary mb-2">
            <span>Perplexité t-SNE</span>
            <span className="font-mono text-sky-700 dark:text-sky-400">{perplexity}</span>
          </label>
          <input
            type="range"
            min="5"
            max="50"
            step="5"
            value={perplexity}
            onChange={(e) => setPerplexity(parseInt(e.target.value, 10))}
            className="w-full accent-sky-500"
          />
        </div>
        <div className="flex justify-end">
          <div className="inline-flex rounded-lg border border-border bg-surface p-1">
            {(["tsne", "svd"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition ${
                  mode === m
                    ? "bg-indigo-600 text-white"
                    : "text-secondary hover:text-foreground"
                }`}
              >
                Vue {m.toUpperCase()} 2D
              </button>
            ))}
          </div>
        </div>
      </Card>

      {loading || !data ? (
        <LoadingState message="Calcul des projections SVD et t-SNE..." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-semibold text-foreground">
                Projection {mode.toUpperCase()} ({data.n_movies} films)
              </h3>
              <span className="text-xs text-secondary">
                {data.original_dimensions}D → {data.svd.n_components}D (SVD) → 2D (t-SNE)
              </span>
            </div>
            <ClusterScatterPlot
              points={data.points}
              mode={mode}
              height={460}
              selectedCluster={selectedCluster}
              onSelectCluster={setSelectedCluster}
            />
          </Card>

          <Card>
            <h3 className="text-base font-semibold text-foreground mb-1">
              Variance expliquée (SVD)
            </h3>
            <p className="text-xs text-secondary mb-4">
              Variance cumulée totale :{" "}
              <strong className="text-emerald-700 dark:text-emerald-400 font-mono">
                {(data.svd.total_explained_variance * 100).toFixed(1)}%
              </strong>
            </p>
            <HorizontalBarChart
              maxValue={100}
              unit="%"
              items={data.svd.explained_variance_ratio.map((v, idx) => ({
                label: `SVD #${idx + 1}`,
                value: Number((v * 100).toFixed(1)),
                sublabel: `cumul ${(data.svd.cumulative_variance[idx] * 100).toFixed(1)}%`,
                color: idx < 2 ? "#f59e0b" : "#38bdf8",
              }))}
            />
            <div className="mt-5 rounded-lg border border-border bg-surface/70 p-3 text-xs text-secondary space-y-1">
              <p>
                Perplexité t-SNE utilisée :{" "}
                <strong className="text-foreground">{data.tsne.perplexity_used}</strong>
              </p>
              <p>
                Divergence KL :{" "}
                <strong className="text-foreground font-mono">{data.tsne.kl_divergence}</strong>
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
