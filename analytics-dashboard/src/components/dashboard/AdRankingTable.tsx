"use client";

import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  type ColumnDef,
  type SortingState,
  flexRender,
} from "@tanstack/react-table";
import { useMemo, useState } from "react";
import type { AdCreative } from "@/types/analytics";
import { cn } from "@/lib/utils";

type AdRankingTableState = "loading" | "error" | "empty" | "populated";

interface AdRankingTableProps {
  ads: AdCreative[] | null;
  state?: AdRankingTableState;
  onRetry?: () => void;
  className?: string;
}

function SparklineCell({ data, positive }: { data: number[]; positive: boolean }) {
  if (!data.length) return <span className="text-text-muted">—</span>;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 48;
  const h = 20;
  const points = data
    .map((d, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((d - min) / range) * h;
      return `${x},${y}`;
    })
    .join(" ");
  const color = positive ? "var(--color-success)" : "var(--color-danger)";
  return (
    <svg width={w} height={h} className="inline-block">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function scoreBadge(ad: AdCreative): { label: string; className: string } {
  switch (ad.score) {
    case "winner":
      return ad.rank === 1
        ? { label: "#1 MEJOR", className: "bg-success/20 text-success border-success/40" }
        : { label: "ESCALAR", className: "bg-success/20 text-success border-success/40" };
    case "loser":
      return ad.results === 0
        ? { label: "PAUSAR", className: "bg-danger/20 text-danger border-danger/40" }
        : { label: "BAJO RENDIMIENTO", className: "bg-danger/20 text-danger border-danger/40" };
    case "fatigue":
      return ad.rank === 6
        ? { label: "FATIGA CREATIVA", className: "bg-warning/20 text-warning border-warning/40" }
        : { label: "MONITOREAR", className: "bg-warning/20 text-warning border-warning/40" };
    case "neutral":
    default:
      return { label: "—", className: "bg-bg-elevated text-text-muted border-border" };
  }
}

export function AdRankingTable({
  ads,
  state = "populated",
  onRetry,
  className,
}: AdRankingTableProps) {
  const [sorting, setSorting] = useState<SortingState>([{ id: "rank", desc: false }]);

  const columns = useMemo<ColumnDef<AdCreative>[]>(
    () => [
      {
        accessorKey: "rank",
        header: "#",
        cell: ({ getValue }) => (
          <span className="tabular-nums font-mono text-text-secondary">
            {getValue() as number}
          </span>
        ),
      },
      {
        accessorKey: "name",
        header: "Anuncio",
        cell: ({ row }) => {
          const badge = scoreBadge(row.original);
          return (
            <div className="flex flex-col gap-0.5">
              <span className="font-medium text-text-primary truncate max-w-[180px]">
                {row.original.name}
              </span>
              <span
                className={cn(
                  "inline-flex text-xs px-1.5 py-0.5 rounded border w-fit",
                  badge.className
                )}
              >
                {badge.label}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "campaignName",
        header: "Campaña",
        cell: ({ getValue }) => (
          <span className="text-text-secondary text-sm truncate max-w-[120px] block">
            {getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: "spend",
        header: "Gasto",
        cell: ({ getValue }) => (
          <span className="tabular-nums font-mono text-sm">
            {new Intl.NumberFormat("es-MX", {
              style: "currency",
              currency: "MXN",
              maximumFractionDigits: 0,
            }).format(getValue() as number)}
          </span>
        ),
      },
      {
        accessorKey: "results",
        header: "Resultados",
        cell: ({ getValue }) => (
          <span className="tabular-nums font-mono text-sm">
            {getValue() as number}
          </span>
        ),
      },
      {
        accessorKey: "cpr",
        header: "CPR",
        cell: ({ row }) => {
          const cpr = row.original.cpr;
          return (
            <span className="tabular-nums font-mono text-sm">
              {cpr
                ? new Intl.NumberFormat("es-MX", {
                    style: "currency",
                    currency: "MXN",
                    maximumFractionDigits: 0,
                  }).format(cpr)
                : "—"}
            </span>
          );
        },
      },
      {
        accessorKey: "ctr",
        header: "CTR",
        cell: ({ getValue }) => (
          <span className="tabular-nums font-mono text-sm">
            {(getValue() as number).toFixed(2)}%
          </span>
        ),
      },
      {
        accessorKey: "frequency",
        header: "Frec.",
        cell: ({ getValue }) => (
          <span className="tabular-nums font-mono text-sm">
            {(getValue() as number).toFixed(1)}
          </span>
        ),
      },
      {
        id: "sparkline",
        header: "Tendencia",
        cell: ({ row }) => (
          <SparklineCell
            data={row.original.sparkline}
            positive={row.original.score === "winner" || row.original.score === "neutral"}
          />
        ),
      },
    ],
    []
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table API returns unstable refs
  const table = useReactTable({
    data: ads ?? [],
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (state === "loading") {
    return (
      <div className={cn("card-base p-4 md:p-6 overflow-hidden", className)}>
        <div className="h-5 w-32 bg-bg-elevated rounded animate-pulse mb-4" />
        <div className="space-y-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-12 bg-bg-elevated rounded animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={cn("card-base p-4 md:p-6", className)}>
        <p className="text-text-secondary text-sm">Error al cargar tabla</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 text-sm text-info hover:underline"
          >
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (state === "empty" || !ads?.length) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 flex flex-col items-center justify-center gap-2 text-text-muted text-sm py-12",
          className
        )}
      >
        <span>Sin anuncios</span>
        <span className="text-xs">Conecta un Sheet para ver datos</span>
      </div>
    );
  }

  return (
    <div className={cn("card-base overflow-hidden", className)}>
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-medium text-text-primary">Ranking de anuncios</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px]">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="text-left py-3 px-4 text-xs font-medium text-text-secondary whitespace-nowrap"
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-border-subtle hover:bg-bg-elevated/50 transition-colors"
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className="py-3 px-4 text-sm text-text-primary"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
