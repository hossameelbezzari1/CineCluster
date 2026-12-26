import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { apiPost } from "@/lib/api";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get("token") || "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await apiPost("/auth/reset-password", { token, new_password: password });
      navigate("/login");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de réinitialisation");
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[#0B0B0F] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#141419] p-8 space-y-5">
        <h1 className="text-xl font-bold">Réinitialiser le mot de passe</h1>
        {error && <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Jeton de réinitialisation"
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2.5 text-sm text-white"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Nouveau mot de passe (min 6 car.)"
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2.5 text-sm text-white"
          />
          <button className="w-full rounded-lg bg-[#E50914] py-2.5 text-sm font-semibold text-white hover:bg-[#C11119] cursor-pointer">
            Mettre à jour le mot de passe
          </button>
        </form>
        <Link to="/login" className="block text-center text-xs text-zinc-400 hover:text-white">
          Retour à la connexion
        </Link>
      </div>
    </div>
  );
}
