import React from "react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white dark:border-zinc-800/80 dark:bg-zinc-900/70 backdrop-blur-sm p-5 shadow-sm dark:shadow-lg dark:shadow-black/20 ${className}`}
    >
      {children}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  icon,
  accent = "amber",
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  accent?: "amber" | "sky" | "emerald" | "purple";
}) {
  const accentMap = {
    amber: "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    sky: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
    emerald: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    purple: "text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20",
  };
  return (
    <Card className="flex items-start justify-between gap-4">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-zinc-400">{label}</p>
        <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-zinc-100">{value}</p>
        {sub && <p className="mt-1 text-xs text-slate-500 dark:text-zinc-500">{sub}</p>}
      </div>
      {icon && (
        <div className={`rounded-lg border p-2.5 ${accentMap[accent]}`}>{icon}</div>
      )}
    </Card>
  );
}

export function Badge({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md border border-slate-200 bg-slate-100 dark:border-zinc-700/70 dark:bg-zinc-800/80 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-zinc-200 ${className}`}
    >
      {children}
    </span>
  );
}

export function LoadingState({ message = "Chargement..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500 dark:text-zinc-400">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 dark:border-zinc-700 border-t-indigo-600 dark:border-t-indigo-400" />
      <p className="mt-3 text-sm">{message}</p>
    </div>
  );
}
