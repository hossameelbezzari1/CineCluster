import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ScatterPoint } from "@/types";
import { getClusterColor } from "@/lib/api";

interface Props {
  points: ScatterPoint[];
  mode: "tsne" | "svd";
  height?: number;
  selectedCluster?: number | null;
  onSelectCluster?: (cid: number | null) => void;
}

export function ClusterScatterPlot({
  points,
  mode,
  height = 420,
  selectedCluster = null,
  onSelectCluster,
}: Props) {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState<ScatterPoint | null>(null);

  const clusters = useMemo(() => {
    const s = new Set<number>();
    points.forEach((p) => s.add(p.cluster_label));
    return Array.from(s).sort((a, b) => a - b);
  }, [points]);

  const { minX, maxX, minY, maxY } = useMemo(() => {
    if (points.length === 0) return { minX: -1, maxX: 1, minY: -1, maxY: 1 };
    const xs = points.map((p) => (mode === "tsne" ? p.tsne_x : p.svd_x));
    const ys = points.map((p) => (mode === "tsne" ? p.tsne_y : p.svd_y));
    const padX = (Math.max(...xs) - Math.min(...xs)) * 0.08 || 1;
    const padY = (Math.max(...ys) - Math.min(...ys)) * 0.08 || 1;
    return {
      minX: Math.min(...xs) - padX,
      maxX: Math.max(...xs) + padX,
      minY: Math.min(...ys) - padY,
      maxY: Math.max(...ys) + padY,
    };
  }, [points, mode]);

  const width = 760;
  const pad = 36;

  const scaleX = (x: number) =>
    pad + ((x - minX) / (maxX - minX || 1)) * (width - pad * 2);
  const scaleY = (y: number) =>
    height - pad - ((y - minY) / (maxY - minY || 1)) * (height - pad * 2);

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-xl border border-border bg-surface/80">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto block select-none"
        >
          {/* Subtle grid */}
          {[0.25, 0.5, 0.75].map((t) => (
            <g key={t} stroke="var(--cc-border)" strokeDasharray="3 4" strokeWidth="1">
              <line
                x1={pad}
                x2={width - pad}
                y1={pad + t * (height - pad * 2)}
                y2={pad + t * (height - pad * 2)}
              />
              <line
                y1={pad}
                y2={height - pad}
                x1={pad + t * (width - pad * 2)}
                x2={pad + t * (width - pad * 2)}
              />
            </g>
          ))}

          {/* Points */}
          {points.map((p) => {
            const cx = scaleX(mode === "tsne" ? p.tsne_x : p.svd_x);
            const cy = scaleY(mode === "tsne" ? p.tsne_y : p.svd_y);
            const isDimmed =
              selectedCluster !== null && p.cluster_label !== selectedCluster;
            const isHovered = hovered?.movie_id === p.movie_id;
            const radius = isHovered ? 7.5 : Math.max(4, Math.min(6.5, p.avg_rating * 1.25));
            return (
              <circle
                key={p.movie_id}
                cx={cx}
                cy={cy}
                r={radius}
                fill={getClusterColor(p.cluster_label)}
                fillOpacity={isDimmed ? 0.14 : isHovered ? 1 : 0.85}
                stroke={isHovered ? "var(--cc-foreground)" : "var(--cc-surface)"}
                strokeWidth={isHovered ? 2 : 0.8}
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHovered(p)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => navigate(`/movies/${p.movie_id}`)}
              />
            );
          })}

          {/* Axis labels */}
          <text
            x={width / 2}
            y={height - 10}
            textAnchor="middle"
            className="fill-muted-foreground text-[11px]"
          >
            {mode === "tsne" ? "t-SNE Dimension 1" : "SVD Component 1"}
          </text>
          <text
            x={14}
            y={height / 2}
            textAnchor="middle"
            transform={`rotate(-90 14 ${height / 2})`}
            className="fill-muted-foreground text-[11px]"
          >
            {mode === "tsne" ? "t-SNE Dimension 2" : "SVD Component 2"}
          </text>
        </svg>

        {/* Floating Tooltip */}
        {hovered && (
          <div className="pointer-events-none absolute top-3 right-3 max-w-xs rounded-lg border border-border bg-surface/95 p-3 shadow-xl">
            <div className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: getClusterColor(hovered.cluster_label) }}
              />
              <span className="text-xs font-semibold text-foreground truncate">
                {hovered.title}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-secondary">
              {hovered.genres.join(" · ")}
            </p>
            <div className="mt-2 flex items-center gap-3 text-[11px] text-secondary">
              <span>★ {hovered.avg_rating}</span>
              <span>{hovered.rating_count} notes</span>
              <span>{hovered.duration_min} min</span>
              <span className="text-amber-700 dark:text-amber-400">
                {hovered.cluster_label === -1 ? "Bruit" : `Cluster #${hovered.cluster_label}`}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Interactive Cluster Legend */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => onSelectCluster?.(null)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium border transition ${
            selectedCluster === null
              ? "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : "border-border bg-surface text-secondary hover:text-foreground"
          }`}
        >
          Tous ({points.length})
        </button>
        {clusters.map((cid) => {
          const count = points.filter((p) => p.cluster_label === cid).length;
          const active = selectedCluster === cid;
          return (
            <button
              key={cid}
              onClick={() => onSelectCluster?.(active ? null : cid)}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium border transition ${
                active
                  ? "border-zinc-400 bg-muted text-foreground"
                  : "border-border bg-surface text-secondary hover:border-border"
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: getClusterColor(cid) }}
              />
              {cid === -1 ? "Bruit (-1)" : `Cluster #${cid}`}
              <span className="text-muted-foreground">({count})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
