import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Save } from "lucide-react";
import { apiPut } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

export default function UserSettingsPage() {
  const { user, refreshUser, notify } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [language, setLanguage] = useState("fr");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-white">Paramètres</h1>
        <Link to="/login?next=/settings" className="inline-block rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white">
          Se connecter
        </Link>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiPut("/user/preferences", {
        name,
        language,
        ...(currentPassword && newPassword ? { current_password: currentPassword, new_password: newPassword } : {}),
      });
      await refreshUser();
      setCurrentPassword("");
      setNewPassword("");
      notify("Paramètres mis à jour", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Erreur de sauvegarde", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Paramètres du compte</h1>
        <p className="text-sm text-zinc-400 mt-1">Gérez vos informations, votre mot de passe et vos préférences.</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-zinc-800 bg-[#141419] p-6 space-y-5">
        <div>
          <label className="block text-xs text-zinc-400 mb-1">Nom d'affichage</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white"
          />
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">Langue de l'interface</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white"
          >
            <option value="fr">Français</option>
            <option value="en">English</option>
          </select>
        </div>

        <div className="border-t border-zinc-800 pt-4 space-y-3">
          <h2 className="text-sm font-bold text-white">Changer le mot de passe (optionnel)</h2>
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Mot de passe actuel"
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white"
          />
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Nouveau mot de passe (min 6 caractères)"
            className="w-full rounded-lg border border-zinc-800 bg-[#0B0B0F] px-3 py-2 text-sm text-white"
          />
        </div>

        <button
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C11119] disabled:opacity-50 cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? "Enregistrement..." : "Enregistrer"}
        </button>
      </form>
    </div>
  );
}
