import React, { useState } from "react";
import { Search } from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { apiPut } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { Card, Badge, LoadingState } from "@/components/ui/Card";
import { UserItem } from "@/types";

export default function AdminUsersPage() {
  const { notify } = useAuth();
  const [search, setSearch] = useState("");
  const { data, loading, reload } = useFetch<{ users: UserItem[] }>("/admin/users", { search });

  const updateUser = async (id: number, patch: Partial<UserItem>) => {
    try {
      await apiPut(`/admin/users/${id}`, patch);
      notify("Utilisateur mis à jour", "success");
      reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Erreur", "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">Gestion des Utilisateurs</h2>
        <p className="mt-1 text-sm text-secondary">Gérez les comptes, les rôles (User / Admin) et les statuts d'activation.</p>
      </div>

      <Card>
        <div className="relative max-w-sm mb-4">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom ou email..."
            className="w-full rounded-lg border border-border bg-surface pl-9 pr-3 py-2 text-sm text-foreground"
          />
        </div>

        {loading ? (
          <LoadingState message="Chargement des utilisateurs..." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-secondary">
                <tr>
                  <th className="py-2 pr-4">Nom</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Rôle</th>
                  <th className="py-2 pr-4">Statut</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data?.users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 pr-4 font-medium text-foreground">{u.name}</td>
                    <td className="py-3 pr-4 text-secondary font-mono">{u.email}</td>
                    <td className="py-3 pr-4">
                      <select
                        value={u.role}
                        onChange={(e) => updateUser(u.id, { role: e.target.value })}
                        className="rounded border border-border bg-surface px-2 py-1 text-xs text-foreground"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge
                        className={
                          u.is_active
                            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                            : "bg-rose-500/15 border-rose-500/30 text-rose-500"
                        }
                      >
                        {u.is_active ? "Actif" : "Suspendu"}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                        className="rounded-md border border-border px-2.5 py-1 text-xs text-secondary hover:text-foreground cursor-pointer"
                      >
                        {u.is_active ? "Désactiver" : "Réactiver"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
