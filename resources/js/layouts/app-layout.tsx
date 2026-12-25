import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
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
} from "lucide-react";

const groups = [
  {
    label: "ESPACE DE TRAVAIL",
    items: [
      { to: "/", label: "Tableau de bord", icon: LayoutDashboard },
      { to: "/movies", label: "Catalogue de films", icon: Film },
      { to: "/datasets", label: "Jeux de données", icon: Database },
    ],
  },
  {
    label: "MACHINE LEARNING",
    items: [
      { to: "/preprocessing", label: "Prétraitement", icon: SlidersHorizontal },
      { to: "/reduction", label: "Réduction de dimension", icon: GitBranch },
      { to: "/clustering", label: "Clustering", icon: Boxes },
      { to: "/evaluation", label: "Évaluation", icon: BarChart3 },
    ],
  },
  {
    label: "EXPLORATION",
    items: [
      { to: "/recommendations", label: "Films voisins", icon: Sparkles },
    ],
  },
];

type Theme = "light" | "dark" | "system";

const iconBtnBase =
  "inline-flex items-center justify-center rounded-lg p-1.5 cursor-pointer text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400";

export function AppLayout() {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("cinecluster-theme");
    return saved === "light" || saved === "dark" ? saved : "system";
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

  const current = groups
    .flatMap((g) => g.items)
    .find((i) =>
      i.to === "/"
        ? pathname === "/"
        : pathname.startsWith(i.to + "/") || pathname === i.to
    );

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
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white">
            <Clapperboard size={21} />
          </div>
          <div className={collapsed ? "lg:hidden" : ""}>
            <div className="font-bold tracking-tight text-slate-900 dark:text-white">
              CineCluster
            </div>
            <div className="text-xs text-slate-500 dark:text-zinc-400">
              ML Studio · ISGA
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

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {groups.map((group) => (
            <section key={group.label}>
              <div
                className={`mb-2 px-2 text-[10px] font-semibold tracking-wider text-slate-500 dark:text-zinc-400 ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                {group.label}
              </div>
              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/"}
                    title={label}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 dark:focus-visible:outline-indigo-400 ${
                        isActive
                          ? "bg-indigo-50 font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      }`
                    }
                  >
                    <Icon size={18} className="shrink-0" />
                    <span className={collapsed ? "lg:hidden" : ""}>{label}</span>
                  </NavLink>
                ))}
              </div>
            </section>
          ))}
        </nav>

        <div className="border-t border-slate-200 dark:border-zinc-800 p-4 text-xs text-slate-500 dark:text-zinc-400">
          <div className={collapsed ? "lg:hidden" : ""}>
            <strong className="text-slate-700 dark:text-zinc-200">ML26-B18</strong>
            <p className="mt-1">Apprentissage non supervisé</p>
          </div>
          <button
            className={`mt-2 hidden lg:inline-flex ${iconBtnBase}`}
            aria-label="Basculer la barre latérale"
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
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
              Workspace
            </span>
            <ChevronRight
              size={14}
              className="hidden sm:block text-slate-400 dark:text-zinc-500"
            />
            <span className="truncate font-medium text-slate-900 dark:text-zinc-100">
              {current?.label || "CineCluster"}
            </span>
          </div>

          <div
            className="flex gap-1 rounded-lg bg-slate-100 dark:bg-zinc-800 p-1"
            aria-label="Thème"
          >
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
                aria-pressed={theme === id}
                onClick={() => setTheme(id)}
                className={`${iconBtnBase} ${
                  theme === id
                    ? "bg-white text-indigo-600 shadow-xs dark:bg-zinc-900 dark:text-indigo-300"
                    : ""
                }`}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>
        </header>

        <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
