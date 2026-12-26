import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Clapperboard, LogIn } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const nextUrl = params.get("next") || "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email, password);
      navigate(nextUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Identifiants invalides");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[#0B0B0F] px-4 py-12 text-white">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#141419] p-8 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#E50914] text-white">
              <Clapperboard className="h-5 w-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight">
              CINE<span className="text-[#E50914]">CLUSTER</span>
            </span>
          </Link>
          <h1 className="text-xl font-bold pt-2">Connexion</h1>
          <p className="text-xs text-zinc-400">Accédez à votre liste, vos favoris et vos recommandations IA.</p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-zinc-400">Mot de passe</label>
              <Link to="/forgot-password" className="text-xs text-zinc-400 hover:text-white">
                Mot de passe oublié ?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2.5 text-sm text-white focus:border-[#E50914] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#E50914] py-2.5 text-sm font-semibold text-white hover:bg-[#C11119] disabled:opacity-50 cursor-pointer"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? "Connexion..." : "Se connecter"}
          </button>
        </form>

        <div className="rounded-lg border border-zinc-800 bg-[#0B0B0F] p-3 text-[11px] text-zinc-400 space-y-1">
          <p className="font-semibold text-zinc-300">Comptes de démonstration :</p>
          <p className="font-mono">Admin : admin@cinecluster.local / Admin123!</p>
          <p className="font-mono">User  : demo@cinecluster.local / Demo123!</p>
        </div>

        <p className="text-center text-xs text-zinc-400">
          Nouveau sur CineCluster ?{" "}
          <Link to="/register" className="font-semibold text-white hover:text-[#E50914]">
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
