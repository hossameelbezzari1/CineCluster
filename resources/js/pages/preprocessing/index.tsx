import React, { useState } from "react";
import { SlidersHorizontal, Layers, CheckCircle2, Scale } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, KpiCard, Badge, LoadingState } from "@/components/ui/Card";
import { HorizontalBarChart } from "@/components/charts/BarChart";

interface NumericStats {
  mean: number;
  std: number;
  min: number;
  max: number;
}

interface PreprocessingResponse {
  status: string;
  movies_count: number;
  n_features: number;
  n_genres: number;
  genre_weight: number;
  numeric_weight: number;
  weight_impact?: {
    genre_variance_share: number;
    numeric_variance_share: number;
    avg_vector_norm: number;
    genre_active_value: number;
  };
  feature_names: string[];
  genre_distribution: { genre: string; count: number; percentage: number }[];
  numeric_summary: Record<string, NumericStats>;
  scaled_numeric_summary?: Record<string, NumericStats>;
  sample_rows: {
    movie_id: number;
    title: string;
    active_genres: string[];
    genre_vector_sum: number;
    genre_weighted_sum?: number;
    vector_norm?: number;
    avg_rating: number;
    rating_count: number;
    duration_min: number;
    release_year: number;
    scaled_avg_rating?: number;
    scaled_popularity?: number;
    scaled_duration?: number;
    scaled_year?: number;
  }[];
}

function formatSigned(val?: number) {
  if (val === undefined || val === null) return "0.00";
  return `${val >= 0 ? "+" : ""}${val.toFixed(2)}`;
}

export default function PreprocessingPage() {
  const [genreWeight, setGenreWeight] = useState(1.5);
  const [numericWeight, setNumericWeight] = useState(1.0);

  const { data, loading } = useFetch<PreprocessingResponse>("/preprocessing", {
    genre_weight: genreWeight,
    numeric_weight: numericWeight,
  });

  const impact = data?.weight_impact;
  const scaledStats = data?.scaled_numeric_summary ?? data?.numeric_summary ?? {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-zinc-100">
            Prétraitement & Encodage Multi-Genres
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">
            Nettoyage, encodage multi-label des genres (MultiLabelBinarizer) et standardisation (StandardScaler).
          </p>
        </div>
        {loading && data && (
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
            <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-500" />
            Recalcul de la matrice...
          </span>
        )}
      </div>

      {/* Interactive Weights */}
      <Card className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="flex justify-between text-xs font-medium text-slate-600 dark:text-zinc-300 mb-2">
              <span>Poids des genres encodés (MultiLabelBinarizer)</span>
              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                {genreWeight.toFixed(1)}x
              </span>
            </label>
            <input
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={genreWeight}
              onChange={(e) => setGenreWeight(parseFloat(e.target.value))}
              className="w-full cursor-pointer accent-indigo-500"
            />
          </div>
          <div>
            <label className="flex justify-between text-xs font-medium text-slate-600 dark:text-zinc-300 mb-2">
              <span>Poids des variables numériques (Note, Popularité, Durée, Année)</span>
              <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                {numericWeight.toFixed(1)}x
              </span>
            </label>
            <input
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={numericWeight}
              onChange={(e) => setNumericWeight(parseFloat(e.target.value))}
              className="w-full cursor-pointer accent-sky-500"
            />
          </div>
        </div>

        {/* Live Variance Split Bar */}
        {impact && (
          <div className="border-t border-slate-200 dark:border-zinc-800 pt-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                Influence Genres : {impact.genre_variance_share}%
              </span>
              <span className="font-mono text-slate-500 dark:text-zinc-400">
                Norme L2 moyenne : <strong className="text-slate-800 dark:text-zinc-200">{impact.avg_vector_norm}</strong>
              </span>
              <span className="font-medium text-sky-600 dark:text-sky-400">
                Influence Numérique : {impact.numeric_variance_share}%
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-zinc-800">
              <div
                className="bg-indigo-500 transition-all duration-200"
                style={{ width: `${impact.genre_variance_share}%` }}
              />
              <div
                className="bg-sky-500 transition-all duration-200"
                style={{ width: `${impact.numeric_variance_share}%` }}
              />
            </div>
          </div>
        )}
      </Card>

      {!data ? (
        <LoadingState message="Calcul de la matrice de caractéristiques..." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              label="Films traités"
              value={data.movies_count}
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <KpiCard
              label="Genres encodés"
              value={data.n_genres}
              sub={`Valeur active : ${data.genre_weight.toFixed(1)}`}
              icon={<Layers className="h-5 w-5" />}
              accent="amber"
            />
            <KpiCard
              label="Dimensions totales"
              value={data.n_features}
              sub="Genres + features standardisées"
              icon={<SlidersHorizontal className="h-5 w-5" />}
              accent="sky"
            />
            <KpiCard
              label="Norme L2 moyenne"
              value={impact ? impact.avg_vector_norm.toFixed(2) : "—"}
              sub={
                impact
                  ? `${impact.genre_variance_share}% genres · ${impact.numeric_variance_share}% num.`
                  : "Pondération active"
              }
              icon={<Scale className="h-5 w-5" />}
              accent="purple"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100 mb-4">
                Distribution des genres encodés
              </h3>
              <HorizontalBarChart
                items={data.genre_distribution.slice(0, 12).map((g) => ({
                  label: g.genre,
                  value: g.count,
                  sublabel: `${g.percentage}%`,
                }))}
              />
            </Card>

            <Card>
              <div className="flex items-center justify-between gap-2 mb-4">
                <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                  Variables numériques standardisées
                </h3>
                <span className="rounded-md bg-sky-500/10 border border-sky-500/20 px-2 py-0.5 font-mono text-xs text-sky-600 dark:text-sky-400">
                  ×{data.numeric_weight.toFixed(1)}
                </span>
              </div>
              <div className="space-y-3">
                {Object.entries(scaledStats).map(([key, stats]) => (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-200 bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950/70 p-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <span className="font-mono text-xs text-indigo-600 dark:text-indigo-300">
                      {key}
                    </span>
                    <div className="flex gap-4 text-xs text-slate-600 dark:text-zinc-300">
                      <span>
                        moy: <strong>{stats.mean.toFixed(2)}</strong>
                      </span>
                      <span>
                        σ: <strong className="text-sky-600 dark:text-sky-400">{stats.std.toFixed(2)}</strong>
                      </span>
                      <span className="font-mono text-slate-500 dark:text-zinc-400">
                        [{stats.min.toFixed(2)} .. {stats.max.toFixed(2)}]
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
                Aperçu des vecteurs encodés & pondérés
              </h3>
              <span className="text-xs text-slate-500 dark:text-zinc-400">
                Genre actif = <strong className="font-mono text-indigo-600 dark:text-indigo-400">{data.genre_weight.toFixed(1)}</strong> · Numérique ×<strong className="font-mono text-sky-600 dark:text-sky-400">{data.numeric_weight.toFixed(1)}</strong>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                  <tr>
                    <th className="py-2 pr-4">Film</th>
                    <th className="py-2 pr-4">Genres encodés ({data.genre_weight.toFixed(1)})</th>
                    <th className="py-2 pr-4">Σ Genres</th>
                    <th className="py-2 pr-4">Note (z)</th>
                    <th className="py-2 pr-4">Pop. (z)</th>
                    <th className="py-2 pr-4">Durée (z)</th>
                    <th className="py-2 pr-4">Année (z)</th>
                    <th className="py-2">‖x‖ L2</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-zinc-800/60">
                  {data.sample_rows.map((r) => (
                    <tr key={r.movie_id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-zinc-100">
                        {r.title}
                      </td>
                      <td className="py-2.5 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {r.active_genres.map((g) => (
                            <Badge key={g}>{g}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-indigo-600 dark:text-indigo-400">
                        {(r.genre_weighted_sum ?? r.genre_vector_sum * data.genre_weight).toFixed(1)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-sky-600 dark:text-sky-400">
                        {formatSigned(r.scaled_avg_rating)}
                        <span className="ml-1 text-[10px] text-slate-400 dark:text-zinc-500">
                          (★{r.avg_rating})
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-sky-600 dark:text-sky-400">
                        {formatSigned(r.scaled_popularity)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-sky-600 dark:text-sky-400">
                        {formatSigned(r.scaled_duration)}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-sky-600 dark:text-sky-400">
                        {formatSigned(r.scaled_year)}
                      </td>
                      <td className="py-2.5 font-mono font-semibold text-purple-600 dark:text-purple-400">
                        {r.vector_norm !== undefined ? r.vector_norm.toFixed(2) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
