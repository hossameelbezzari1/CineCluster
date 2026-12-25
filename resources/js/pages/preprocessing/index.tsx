import React, { useState } from "react";
import { SlidersHorizontal, Layers, CheckCircle2 } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, KpiCard, Badge, LoadingState } from "@/components/ui/Card";
import { HorizontalBarChart } from "@/components/charts/BarChart";

interface PreprocessingResponse {
  status: string;
  movies_count: number;
  n_features: number;
  n_genres: number;
  genre_weight: number;
  numeric_weight: number;
  feature_names: string[];
  genre_distribution: { genre: string; count: number; percentage: number }[];
  numeric_summary: Record<string, { mean: number; std: number; min: number; max: number }>;
  sample_rows: {
    movie_id: number;
    title: string;
    active_genres: string[];
    genre_vector_sum: number;
    avg_rating: number;
    rating_count: number;
    duration_min: number;
    release_year: number;
  }[];
}

export default function PreprocessingPage() {
  const [genreWeight, setGenreWeight] = useState(1.5);
  const [numericWeight, setNumericWeight] = useState(1.0);

  const { data, loading } = useFetch<PreprocessingResponse>("/preprocessing", {
    genre_weight: genreWeight,
    numeric_weight: numericWeight,
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Prétraitement & Encodage Multi-Genres</h2>
        <p className="mt-1 text-sm text-secondary">
          Nettoyage, encodage multi-label des genres (MultiLabelBinarizer) et standardisation (StandardScaler).
        </p>
      </div>

      {/* Interactive Weights */}
      <Card className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="flex justify-between text-xs font-medium text-secondary mb-2">
            <span>Poids des genres encodés (MultiLabelBinarizer)</span>
            <span className="font-mono text-indigo-700 dark:text-indigo-400">{genreWeight.toFixed(1)}x</span>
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
        <div>
          <label className="flex justify-between text-xs font-medium text-secondary mb-2">
            <span>Poids des variables numériques (Note, Popularité, Durée, Année)</span>
            <span className="font-mono text-sky-700 dark:text-sky-400">{numericWeight.toFixed(1)}x</span>
          </label>
          <input
            type="range"
            min="0.5"
            max="3.0"
            step="0.1"
            value={numericWeight}
            onChange={(e) => setNumericWeight(parseFloat(e.target.value))}
            className="w-full accent-sky-500"
          />
        </div>
      </Card>

      {loading || !data ? (
        <LoadingState message="Calcul de la matrice de caractéristiques..." />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <KpiCard
              label="Films traités"
              value={data.movies_count}
              icon={<CheckCircle2 className="h-5 w-5" />}
              accent="emerald"
            />
            <KpiCard
              label="Genres encodés"
              value={data.n_genres}
              sub="Colonnes binaires multi-label"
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <h3 className="text-base font-semibold text-foreground mb-4">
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
              <h3 className="text-base font-semibold text-foreground mb-4">
                Statistiques des variables numériques
              </h3>
              <div className="space-y-3">
                {Object.entries(data.numeric_summary).map(([key, stats]) => (
                  <div
                    key={key}
                    className="rounded-lg border border-border bg-surface/70 p-3 flex items-center justify-between"
                  >
                    <span className="font-mono text-xs text-indigo-700 dark:text-indigo-300">{key}</span>
                    <div className="flex gap-4 text-xs text-secondary">
                      <span>moy: <strong>{stats.mean}</strong></span>
                      <span>σ: <strong>{stats.std}</strong></span>
                      <span className="text-muted-foreground">[{stats.min} .. {stats.max}]</span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card>
            <h3 className="text-base font-semibold text-foreground mb-4">
              Aperçu des vecteurs encodés
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-secondary">
                  <tr>
                    <th className="py-2 pr-4">Film</th>
                    <th className="py-2 pr-4">Genres encodés (1)</th>
                    <th className="py-2 pr-4">Note</th>
                    <th className="py-2 pr-4">Popularité</th>
                    <th className="py-2 pr-4">Durée</th>
                    <th className="py-2">Année</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.sample_rows.map((r) => (
                    <tr key={r.movie_id}>
                      <td className="py-2.5 pr-4 font-medium text-foreground">{r.title}</td>
                      <td className="py-2.5 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {r.active_genres.map((g) => (
                            <Badge key={g}>{g}</Badge>
                          ))}
                        </div>
                      </td>
                      <td className="py-2.5 pr-4 text-indigo-700 dark:text-indigo-400">★ {r.avg_rating}</td>
                      <td className="py-2.5 pr-4 text-secondary">{r.rating_count}</td>
                      <td className="py-2.5 pr-4 text-secondary">{r.duration_min}m</td>
                      <td className="py-2.5 text-secondary">{r.release_year}</td>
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
