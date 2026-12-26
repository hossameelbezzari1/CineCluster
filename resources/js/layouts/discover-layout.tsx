import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Clapperboard,
  Search,
  Sparkles,
  User,
  LogOut,
  Heart,
  Bookmark,
  History,
  Star,
  Settings,
  FlaskConical,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { SearchModal } from "@/components/shared/SearchModal";

const NAV_LINKS = [
  { to: "/", label: "Accueil", end: true },
  { to: "/browse", label: "Explorer" },
  { to: "/collections", label: "Collections IA" },
  { to: "/recommendations", label: "Recommandations" },
  { to: "/my-list", label: "Ma Liste" },
];

export function DiscoverLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="discover-shell flex min-h-dvh flex-col bg-[#0B0B0F] text-white">
      {/* Sticky Transparent Header */}
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          scrolled
            ? "bg-[#0B0B0F]/95 border-b border-zinc-800/80 backdrop-blur-md"
            : "bg-gradient-to-b from-black/90 via-black/50 to-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Brand + Nav */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2.5 cursor-pointer">
              <div className="grid h-9 w-9 place-items-center rounded-lg bg-[#E50914] text-white shadow-lg shadow-[#E50914]/25">
                <Clapperboard className="h-5 w-5" />
              </div>
              <div className="leading-none">
                <span className="text-lg font-extrabold tracking-tight text-white">
                  CINE<span className="text-[#E50914]">CLUSTER</span>
                </span>
                <span className="block text-[10px] tracking-widest text-zinc-400 uppercase">
                  AI Discovery
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `rounded-md px-3 py-1.5 text-sm font-medium transition cursor-pointer ${
                      isActive ? "text-white bg-white/10" : "text-zinc-300 hover:text-white hover:bg-white/5"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#141419]/90 px-3 py-1.5 text-xs text-zinc-300 hover:border-zinc-600 hover:text-white transition cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Rechercher</span>
              <kbd className="hidden lg:inline rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                Ctrl+K
              </kbd>
            </button>

            {isAdmin && (
              <Link
                to="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-[#1C1C24] px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:border-[#E50914]/60 hover:text-white transition cursor-pointer"
              >
                <FlaskConical className="h-3.5 w-3.5 text-[#E50914]" /> ML Studio
              </Link>
            )}

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-[#141419] px-2.5 py-1.5 text-xs font-medium text-white hover:border-zinc-600 cursor-pointer"
                >
                  <span className="grid h-6 w-6 place-items-center rounded-md bg-[#E50914] text-xs font-bold uppercase">
                    {user.name.slice(0, 1)}
                  </span>
                  <span className="hidden sm:inline max-w-[110px] truncate">{user.name}</span>
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-zinc-800 bg-[#141419] p-1.5 shadow-2xl">
                      <div className="border-b border-zinc-800 px-3 py-2">
                        <p className="truncate text-xs font-semibold text-white">{user.name}</p>
                        <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
                      </div>
                      <div className="py-1 space-y-0.5 text-xs">
                        {[
                          { to: "/profile", label: "Mon profil", Icon: User },
                          { to: "/my-list", label: "Ma Liste", Icon: Bookmark },
                          { to: "/favorites", label: "Mes Favoris", Icon: Heart },
                          { to: "/ratings", label: "Mes Notes", Icon: Star },
                          { to: "/history", label: "Historique", Icon: History },
                          { to: "/settings", label: "Paramètres", Icon: Settings },
                        ].map(({ to, label, Icon }) => (
                          <Link
                            key={to}
                            to={to}
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-zinc-300 hover:bg-[#1C1C24] hover:text-white cursor-pointer"
                          >
                            <Icon className="h-3.5 w-3.5" /> {label}
                          </Link>
                        ))}
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[#E50914] hover:bg-[#1C1C24] font-semibold cursor-pointer"
                          >
                            <FlaskConical className="h-3.5 w-3.5" /> Admin ML Studio
                          </Link>
                        )}
                      </div>
                      <div className="border-t border-zinc-800 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            setMenuOpen(false);
                            await logout();
                            navigate("/");
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-zinc-400 hover:bg-red-500/10 hover:text-red-400 cursor-pointer"
                        >
                          <LogOut className="h-3.5 w-3.5" /> Se déconnecter
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-300 hover:text-white transition cursor-pointer"
                >
                  Connexion
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-[#E50914] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C11119] transition cursor-pointer"
                >
                  S'inscrire
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileNav((v) => !v)}
              className="md:hidden rounded-lg p-1.5 text-zinc-300 hover:bg-zinc-800 cursor-pointer"
              aria-label="Menu"
            >
              {mobileNav ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileNav && (
          <div className="md:hidden border-t border-zinc-800 bg-[#0B0B0F] px-4 py-3 space-y-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileNav(false)}
                className="block rounded-lg px-3 py-2 text-sm text-zinc-200 hover:bg-[#141419]"
              >
                {item.label}
              </NavLink>
            ))}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileNav(false)}
                className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#E50914]"
              >
                ML Studio (Admin)
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-16">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-zinc-800/80 bg-[#0B0B0F] py-10 text-xs text-zinc-500">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#E50914]" />
            <span className="font-semibold text-zinc-300">CineCluster — ML26-B18</span>
            <span>· Regroupement non supervisé & Découverte IA</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>Données : MovieLens (GroupLens)</span>
            <span>·</span>
            <span>Métadonnées enrichies via TMDB API (non affilié à TMDB)</span>
            <Link to="/admin" className="text-zinc-400 hover:text-white underline">
              ML Studio
            </Link>
          </div>
        </div>
      </footer>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
