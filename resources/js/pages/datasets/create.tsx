import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Upload, RefreshCw } from "lucide-react";
import { apiPost } from "@/lib/api";
import { Card } from "@/components/ui/Card";

export default function DatasetsCreatePage() {
  const navigate = useNavigate();
  const [name, setName] = useState("MovieLens Custom Import");
  const [source, setSource] = useState("MovieLens (GroupLens)");
  const [reseed, setReseed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleReimport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      await apiPost("/datasets/import", { name, source, reseed_default: reseed });
      navigate("/datasets");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Erreur d'import");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const formData = new FormData(e.currentTarget);
      const res = await fetch("/api/datasets/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error(await res.text());
      navigate("/datasets");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Erreur d'upload");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Link
        to="/datasets"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-amber-400"
      >
        <ArrowLeft className="h-4 w-4" /> Retour aux datasets
      </Link>

      <div>
        <h2 className="text-2xl font-bold text-white">Importer un dataset MovieLens</h2>
        <p className="mt-1 text-sm text-zinc-400">
          Rechargez le jeu de données local ou téléversez vos propres fichiers CSV GroupLens.
        </p>
      </div>

      {message && (
        <Card className="border-rose-500/40 text-rose-300 text-sm">{message}</Card>
      )}

      <Card>
        <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-amber-400" /> Synchroniser depuis storage/app/datasets
        </h3>
        <form onSubmit={handleReimport} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nom du dataset</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Source</label>
              <input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={reseed}
              onChange={(e) => setReseed(e.target.checked)}
              className="rounded border-zinc-700 bg-zinc-950"
            />
            Régénérer le catalogue MovieLens par défaut (200 films + notes + tags)
          </label>
          <button
            disabled={submitting}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
          >
            {submitting ? "Importation..." : "Lancer l'importation"}
          </button>
        </form>
      </Card>

      <Card>
        <h3 className="text-base font-semibold text-white mb-4 flex items-center gap-2">
          <Upload className="h-4 w-4 text-sky-400" /> Téléverser des fichiers CSV MovieLens
        </h3>
        <form onSubmit={handleUpload} className="space-y-4">
          <input type="hidden" name="name" value="Uploaded MovieLens CSV" />
          <input type="hidden" name="source" value="Upload Utilisateur" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">movies.csv (requis)</label>
              <input type="file" name="movies_file" accept=".csv" required className="text-xs text-zinc-300" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">ratings.csv (optionnel)</label>
              <input type="file" name="ratings_file" accept=".csv" className="text-xs text-zinc-300" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">tags.csv (optionnel)</label>
              <input type="file" name="tags_file" accept=".csv" className="text-xs text-zinc-300" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">links.csv (optionnel)</label>
              <input type="file" name="links_file" accept=".csv" className="text-xs text-zinc-300" />
            </div>
          </div>
          <button
            disabled={submitting}
            className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-4 py-2 text-sm font-medium text-sky-300 hover:bg-sky-500/25 disabled:opacity-50"
          >
            Téléverser et importer
          </button>
        </form>
      </Card>
    </div>
  );
}
