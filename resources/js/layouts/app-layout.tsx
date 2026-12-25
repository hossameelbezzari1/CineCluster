import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Film,
  Database,
  SlidersHorizontal,
  GitBranch,
  Boxes,
  BarChart3,
  Sparkles,
  Clapperboard,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Tableau de bord", icon: LayoutDashboard, end: true },
  { to: "/movies", label: "Catalogue Films", icon: Film },
  { to: "/datasets", label: "Datasets MovieLens", icon: Database },
  { to: "/preprocessing", label: "Prétraitement", icon: SlidersHorizontal },
  { to: "/reduction", label: "Réduction (SVD / t-SNE)", icon: GitBranch },
  { to: "/clustering", label: "Clustering", icon: Boxes },
  { to: "/evaluation", label: "Évaluation & Silhouette", icon: BarChart3 },
  { to: "/recommendations", label: "★ Films Voisins", icon: Sparkles },
];

export function AppLayout() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-zinc-800/80 bg-zinc-950/90 flex flex-col">
        <div className="p-5 border-b border-zinc-800/80 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-500 flex items-center justify-center text-zinc-950 shadow-lg shadow-amber-500/20">
            <Clapperboard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-bold text-base tracking-tight text-white">MovieCluster</h1>
            <p className="text-[11px] text-amber-400/90 font-mono">ML26-B18</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 border border-transparent"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-zinc-800/80 text-[11px] text-zinc-500">
          <p className="font-medium text-zinc-400">Pipeline ML</p>
          <p className="mt-0.5">K-Means · Agglomératif · DBSCAN</p>
          <p>SVD · t-SNE · Silhouette</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <div className="mx-auto max-w-7xl p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
