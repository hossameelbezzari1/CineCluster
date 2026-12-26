import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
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
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Monitor,
  Menu,
  X,
  ChevronRight,
  Rocket,
  CloudDownload,
  Users,
  Settings,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const groups = [
  {
    label: "ESPACE DE TRAVAIL",
    items: [
      { to: "/admin", label: "Tableau de bord", icon: LayoutDashboard, end: true },
      { to: "/admin/movies", label: "Catalogue de films", icon: Film },
      { to: "/admin/datasets", label: "Jeux de données", icon: Database },
    ],
  },
  {
    label: "PIPELINE MACHINE LEARNING",
    items: [
      { to: "/admin/preprocessing", label: "Prétraitement", icon: SlidersHorizontal },
      { to: "/admin/reduction", label: "Réduction (SVD/t-SNE)", icon: GitBranch },
      { to: "/admin/clustering", label: "Clustering", icon: Boxes },
      { to: "/admin/evaluation", label: "Évaluation", icon: BarChart3 },
      { to: "/admin/models", label: "Publication modèles", icon: Rocket },
      { to: "/admin/recommendations", label: "Labo Recommandations", icon: Sparkles },
    ],
  },
  {
    label: "ADMINISTRATION",
    items: [
      { to: "/admin/integrations/tmdb", label: "Intégration TMDB", icon: CloudDownload },
      { to: "/admin/users", label: "Utilisateurs", icon: Users },
      { to: "/admin/settings", label: "Paramètres", icon: Settings },
    ],
  },
];

type Theme = "light" | "dark" | "system";

const iconBtnBase =
  "inline-flex items-center justify-center rounded-lg p-1.5 cursor-pointer text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors";

export function AdminLayout() {
  const { user, loading, isAdmin } = useAuth();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("cinecluster-theme");
    return saved === "light" || saved === "dark" ? saved : "dark";
  });
  const [systemDark, setSystemDark] = useState(
    () => matchMedia("(prefers-color-scheme: dark)").matches
  );

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const dark = theme === "dark" || (theme === "system" && systemDark);

  useEffect(() => {
    localStorage.setItem("cinecluster-theme", theme);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  }, [theme, dark]);

  useEffect(() => {
    setMobile(false);
  }, [pathname]);

  if (loading) {
    return (
      <div className="grid h-dvh place-items-center bg-[#0B0B0F] text-zinc-400 text-sm">
        Vérification des droits administrateur...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="grid min-h-dvh place-items-center bg-[#0B0B0F] px-4 text-white">
        <div className="max-w-md rounded-xl border border-zinc-800 bg-[#141419] p-8 text-center space-y-4">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-red-500/15 text-[#E50914]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold">Accès réservé — ML Studio (Admin)</h2>
          <p className="text-sm text-zinc-400">
            {!user
              ? "Connectez-vous avec un compte administrateur pour accéder au studio Machine Learning."
              : "Votre compte ne dispose pas des privilèges administrateur."}
          </p>
          <p className="rounded-lg bg-[#1C1C24] p-2.5 text-xs text-zinc-400 font-mono">
            Admin par défaut : admin@cinecluster.local / Admin123!
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="rounded-lg border border-zinc-700 px-4 py-2 text-xs font-medium text-zinc-300 hover:text-white"
            >
              Retour à Discover
            </Link>
            <Link
              to="/login?next=/admin"
              className="rounded-lg bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C11119]"
            >
              Connexion Admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const current = groups
    .flatMap((g) => g.items)
    .find((i) => (i.end ? pathname === i.to : pathname === i.to || pathname.startsWith(i.to + "/")));

  return (
    <div className="flex h-dvh overflow-hidden bg-slate-50 text-slate-900 dark:bg-zinc-950 dark:text-zinc-100">
      {mobile && (
        <button
          aria-label="Fermer le menu"
          onClick={() => setMobile(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900 transition-all duration-200 lg:static ${
          mobile ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${collapsed ? "w-64 lg:w-[76px]" : "w-64"}`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 dark:border-zinc-800 px-4">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E50914] text-white">
            <Clapperboard size={20} />
          </div>
          <div className={collapsed ? "lg:hidden" : ""}>
            <div className="font-bold tracking-tight text-slate-900 dark:text-white">
              CineCluster
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              ML Studio · Admin
            </div>
          </div>
          <button
            className={`ml-auto lg:hidden ${iconBtnBase}`}
            aria-label="Fermer"
            onClick={() => setMobile(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => (
            <section key={group.label}>
              <div
                className={`mb-2 px-2 text-[10px] font-semibold tracking-wider text-slate-500 dark:text-zinc-400 ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    title={label}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors cursor-pointer ${
                        isActive
                          ? "bg-red-50 font-semibold text-[#E50914] dark:bg-red-500/15 dark:text-red-400"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      }`
                    }
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
        </nav>

        <div className="border-t border-slate-200 dark:border-zinc-800 p-3 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-zinc-300 hover:border-[#E50914]/50 transition"
          >
            <ArrowLeft size={14} className="shrink-0" />
            <span className={collapsed ? "lg:hidden" : ""}>Voir Discover (Public)</span>
          </Link>
          <button
            className={`hidden lg:inline-flex ${iconBtnBase}`}
            aria-label="Basculer la barre latérale"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/85 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-900/85 px-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <button
              className={`lg:hidden ${iconBtnBase}`}
              aria-label="Menu"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </button>
            <span className="hidden sm:inline text-slate-500 dark:text-zinc-400">
              ML Studio
            </span>
            <ChevronRight size={14} className="hidden sm:block text-slate-400 dark:text-zinc-500" />
            <span className="truncate font-medium text-slate-900 dark:text-zinc-100">
              {current?.label || "Administration"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-xs text-slate-500 dark:text-zinc-400">
              {user.name}
            </span>
            <div className="flex gap-1 rounded-lg bg-slate-100 dark:bg-zinc-800 p-1" aria-label="Thème">
              {(
                [
                  { id: "light", Icon: Sun },
                  { id: "dark", Icon: Moon },
                  { id: "system", Icon: Monitor },
                ] as const
              ).map(({ id, Icon }) => (
                <button
                  key={id}
                  title={id}
                  aria-label={id}
                  onClick={() => setTheme(id)}
                  className={`${iconBtnBase} ${
                    theme === id
                      ? "bg-white text-[#E50914] shadow-xs dark:bg-zinc-900 dark:text-red-400"
                      : ""
                  }`}
                >
                  <Icon size={15} />
                </button>
              ))}
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
