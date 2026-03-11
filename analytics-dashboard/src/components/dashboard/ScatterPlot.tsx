"use client";

import { useMemo, useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { AdScore } from "@/types/analytics";
import { cn } from "@/lib/utils";

export interface ScatterPoint {
  id: string;
  name: string;
  x: number;
  y: number;
  score: AdScore;
  cpr?: number;
  spend?: number;
  results?: number;
}

type ScatterPlotState = "loading" | "error" | "empty" | "populated";

const SCORE_COLOR: Record<AdScore, string> = {
  winner: "var(--color-success)",
  loser: "var(--color-danger)",
  neutral: "var(--color-text-muted)",
  fatigue: "var(--color-warning)",
};

interface ScatterPlotProps {
  points: ScatterPoint[] | null;
  xLabel?: string;
  yLabel?: string;
  state?: ScatterPlotState;
  onRetry?: () => void;
  className?: string;
}

export function ScatterPlot({
  points,
  xLabel = "Gasto",
  yLabel = "Resultados",
  state = "populated",
  onRetry,
  className,
}: ScatterPlotProps) {
  const option = useMemo(() => {
    if (!points?.length) return null;
    const seriesByScore = new Map<AdScore, { x: number; y: number; name: string; cpr?: number }[]>();
    for (const p of points) {
      const arr = seriesByScore.get(p.score) ?? [];
      arr.push({ x: p.x, y: p.y, name: p.name, cpr: p.cpr });
      seriesByScore.set(p.score, arr);
    }
    const series = Array.from(seriesByScore.entries()).map(([score, data]) => ({
      name: score,
      type: "scatter",
      symbolSize: 14,
      data: data.map((d) => [d.x, d.y, d.name, d.cpr]),
      itemStyle: { color: SCORE_COLOR[score] },
      label: { show: false },
    }));
    return {
      backgroundColor: "transparent",
      grid: { left: 56, right: 24, top: 24, bottom: 40 },
      xAxis: {
        type: "value",
        name: xLabel,
        nameLocation: "middle",
        nameGap: 28,
        axisLine: { lineStyle: { color: "var(--color-border)" } },
        splitLine: { lineStyle: { color: "var(--color-border-subtle)" } },
        axisLabel: { color: "var(--color-text-muted)", fontSize: 10 },
        nameTextStyle: { color: "var(--color-text-secondary)", fontSize: 11 },
      },
      yAxis: {
        type: "value",
        name: yLabel,
        nameLocation: "middle",
        nameGap: 40,
        axisLine: { lineStyle: { color: "var(--color-border)" } },
        splitLine: { lineStyle: { color: "var(--color-border-subtle)" } },
        axisLabel: { color: "var(--color-text-muted)", fontSize: 10 },
        nameTextStyle: { color: "var(--color-text-secondary)", fontSize: 11 },
      },
      series,
      tooltip: {
        trigger: "item",
        formatter: (params: { data: [number, number, string?, number?] }) => {
          const [x, y, name, cpr] = params.data;
          let s = `${name ?? "Anuncio"}: ${Number(x).toLocaleString()} / ${Number(y).toLocaleString()}`;
          if (cpr != null) s += `<br/>CPR: ${cpr.toLocaleString()}`;
          return s;
        },
        backgroundColor: "var(--color-bg-elevated)",
        borderColor: "var(--color-border)",
        textStyle: { color: "var(--color-text-primary)" },
      },
      legend: {
        bottom: 0,
        textStyle: { color: "var(--color-text-secondary)", fontSize: 11 },
      },
    };
  }, [points, xLabel, yLabel]);

  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current || !option) return;
    const chart = echarts.init(chartRef.current);
    chart.setOption(option);
    const onResize = () => chart.resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      chart.dispose();
    };
  }, [option]);

  if (state === "loading") {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 h-[280px] animate-pulse flex items-center justify-center",
          className
        )}
      >
        <div className="h-4 w-32 bg-bg-elevated rounded" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={cn("card-base p-4 md:p-6", className)}>
        <p className="text-text-secondary text-sm">Error al cargar gráfica</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 text-sm text-info hover:underline">
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (state === "empty" || !points?.length) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 h-[280px] flex flex-col items-center justify-center text-text-muted text-sm",
          className
        )}
      >
        <span>Sin datos para dispersión</span>
      </div>
    );
  }

  return (
    <div className={cn("card-base p-4 md:p-6", className)}>
      <h3 className="text-sm font-medium text-text-primary mb-3 tabular-nums font-mono">
        Inversión vs resultados
      </h3>
      <div ref={chartRef} className="h-[240px] w-full" />
    </div>
  );
}
