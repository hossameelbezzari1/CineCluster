import React, { useState } from "react";
import { Link } from "react-router-dom";
import { apiPost } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiPost<{ message: string; dev_reset_token?: string }>("/auth/forgot-password", {
      email,
    });
    setMessage(res.message);
    setDevToken(res.dev_reset_token || null);
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-[#0B0B0F] px-4 text-white">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#141419] p-8 space-y-5">
        <h1 className="text-xl font-bold">Mot de passe oublié</h1>
        <p className="text-xs text-zinc-400">Entrez votre adresse email pour générer un jeton de réinitialisation.</p>

        {message && (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 space-y-2">
            <p>{message}</p>
            {devToken && (
              <p className="font-mono break-all">
                Jeton local : <strong>{devToken}</strong>{" "}
                <Link to={`/reset-password?token=${encodeURIComponent(devToken)}`} className="underline text-white">
                  Réinitialiser →
                </Link>
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="vous@exemple.com"
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2.5 text-sm text-white"
          />
          <button className="w-full rounded-lg bg-[#E50914] py-2.5 text-sm font-semibold text-white hover:bg-[#C11119] cursor-pointer">
            Générer le lien
          </button>
        </form>

        <Link to="/login" className="block text-center text-xs text-zinc-400 hover:text-white">
          Retour à la connexion
        </Link>
      </div>
    </div>
  );
}
