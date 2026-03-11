"use client";

import { useEffect, useState } from "react";
import { useSpring, useTransform } from "motion/react";
import type { KPIMetric, Currency } from "@/types/analytics";
import { cn } from "@/lib/utils";

type KPICardState = "loading" | "error" | "empty" | "populated";

interface KPICardProps {
  data: KPIMetric | null;
  state?: KPICardState;
  onRetry?: () => void;
  className?: string;
}

function formatValue(
  value: number,
  format: KPIMetric["format"],
  currency?: Currency
): string {
  switch (format) {
    case "currency":
      return new Intl.NumberFormat("es-MX", {
        style: "currency",
        currency: currency ?? "MXN",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(value);
    case "percentage":
      return `${value.toFixed(1)}%`;
    case "multiplier":
      return value.toFixed(2) + "x";
    default:
      return new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(value);
  }
}

function AnimatedValue({
  value,
  format,
  currency,
  className,
}: {
  value: number;
  format: KPIMetric["format"];
  currency?: Currency;
  className?: string;
}) {
  const spring = useSpring(0, { stiffness: 50, damping: 25 });
  const display = useTransform(spring, (v) =>
    formatValue(Math.round(v), format, currency)
  );
  const [text, setText] = useState(() => formatValue(0, format, currency));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useEffect(() => {
    const unsub = display.on("change", (v) => setText(v));
    return unsub;
  }, [display]);

  return (
    <span className={cn("tabular-nums font-mono", className)}>{text}</span>
  );
}

function SparklineMini({
  data,
  positive,
  width = 80,
  height = 28,
}: {
  data: number[];
  positive: boolean;
  width?: number;
  height?: number;
}) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((d, i) => ({
    x: (i / (data.length - 1)) * width,
    y: height - ((d - min) / range) * height,
  }));
  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;
  const color = positive ? "var(--color-success)" : "var(--color-danger)";

  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient
          id={`sparkline-${positive ? "pos" : "neg"}`}
          x1="0"
          x2="0"
          y1="0"
          y2="1"
        >
          <stop stopColor={color} stopOpacity={0.4} offset="0%" />
          <stop stopColor={color} stopOpacity={0} offset="100%" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#sparkline-${positive ? "pos" : "neg"})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function KPICard({ data, state = "populated", onRetry, className }: KPICardProps) {
  if (state === "loading") {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 animate-pulse",
          "flex flex-col gap-2",
          className
        )}
      >
        <div className="h-4 w-24 bg-bg-elevated rounded" />
        <div className="h-8 w-32 bg-bg-elevated rounded font-mono" />
        <div className="h-6 w-full max-w-[80px] bg-bg-elevated rounded mt-2" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 flex flex-col gap-2 items-start",
          className
        )}
      >
        <p className="text-text-secondary text-sm">Error al cargar</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-sm text-info hover:underline"
          >
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (state === "empty" || !data) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 flex flex-col gap-2 text-text-muted text-sm",
          className
        )}
      >
        <span>Sin datos</span>
      </div>
    );
  }

  return (
    <div className={cn("card-base p-4 md:p-6 flex flex-col gap-2", className)}>
      <p className="text-text-secondary text-sm font-medium">{data.label}</p>
      <div className="flex items-end justify-between gap-2">
        <AnimatedValue
          value={data.value}
          format={data.format}
          currency={data.currency}
          className="text-xl md:text-2xl text-text-primary"
        />
        <SparklineMini
          data={data.sparklineData}
          positive={data.trendIsPositive}
        />
      </div>
      <p className="text-text-muted text-xs">
        {data.trend === "up" ? "↑" : data.trend === "down" ? "↓" : "→"} vs. anterior
      </p>
    </div>
  );
}
