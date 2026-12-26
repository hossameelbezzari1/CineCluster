import React from "react";
import { Link } from "react-router-dom";
import { Database, Plus, FileSpreadsheet } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { DatasetItem } from "@/types";

interface DatasetsResponse {
  datasets: DatasetItem[];
  storage_files: { name: string; size_kb: number }[];
}

export default function DatasetsIndexPage() {
  const { data, loading } = useFetch<DatasetsResponse>("/datasets");

  if (loading) return <LoadingState message="Chargement des datasets..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">Datasets MovieLens</h2>
          <p className="mt-1 text-sm text-secondary">
            Gestion des fichiers sources (movies.csv, ratings.csv, tags.csv, links.csv)
          </p>
        </div>
        <Link
          to="/admin/datasets/create"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
        >
          <Plus className="h-4 w-4" /> Importer un dataset
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <h3 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
            <Database className="h-4 w-4 text-indigo-700 dark:text-indigo-400" /> Historique des imports
          </h3>
          <div className="space-y-3">
            {data?.datasets.map((ds) => (
              <div
                key={ds.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface/70 p-4"
              >
                <div>
                  <p className="font-semibold text-foreground">{ds.name}</p>
                  <p className="text-xs text-secondary mt-0.5">Source : {ds.source}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-secondary">
                  <Badge>{ds.movies_count} films</Badge>
                  <Badge>{ds.ratings_count} notes</Badge>
                  <Badge>{ds.tags_count} tags</Badge>
                  <Badge className="bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-400">
                    {ds.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="text-base font-semibold text-foreground mb-4 flex items-center gap-2">
            <FileSpreadsheet className="h-4 w-4 text-sky-700 dark:text-sky-400" /> Fichiers dans storage/app/datasets
          </h3>
          <div className="space-y-2">
            {data?.storage_files.map((f) => (
              <div
                key={f.name}
                className="flex items-center justify-between rounded-lg border border-border bg-surface/60 px-3 py-2 text-sm"
              >
                <span className="font-mono text-foreground">{f.name}</span>
                <span className="text-xs text-secondary">{f.size_kb} KB</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
