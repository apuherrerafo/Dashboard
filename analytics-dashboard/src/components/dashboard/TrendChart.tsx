"use client";

import { useMemo, useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { TrendDataPoint } from "@/types/analytics";
import { cn } from "@/lib/utils";

type TrendChartState = "loading" | "error" | "empty" | "populated";

interface TrendChartProps {
  data: TrendDataPoint[] | null;
  state?: TrendChartState;
  onRetry?: () => void;
  className?: string;
}

export function TrendChart({
  data,
  state = "populated",
  onRetry,
  className,
}: TrendChartProps) {
  const option = useMemo(() => {
    if (!data?.length) return null;
    const dates = data.map((d) => d.date.slice(5));
    return {
      backgroundColor: "transparent",
      grid: { left: 48, right: 24, top: 24, bottom: 32 },
      xAxis: {
        type: "category",
        data: dates,
        axisLine: { lineStyle: { color: "var(--color-border)" } },
        axisLabel: { color: "var(--color-text-muted)", fontSize: 10 },
      },
      yAxis: [
        {
          type: "value",
          name: "Gasto",
          axisLine: { show: false },
          splitLine: { lineStyle: { color: "var(--color-border-subtle)" } },
          axisLabel: { color: "var(--color-text-muted)", fontSize: 10 },
        },
        {
          type: "value",
          name: "Resultados",
          axisLine: { show: false },
          splitLine: { show: false },
          axisLabel: { color: "var(--color-text-muted)", fontSize: 10 },
        },
      ],
      series: [
        {
          name: "Gasto",
          type: "line",
          data: data.map((d) => d.spend),
          smooth: true,
          symbol: "none",
          lineStyle: { color: "var(--color-info)" },
          areaStyle: { opacity: 0.15, color: "var(--color-info)" },
        },
        {
          name: "Resultados",
          type: "line",
          yAxisIndex: 1,
          data: data.map((d) => d.results),
          smooth: true,
          symbol: "none",
          lineStyle: { color: "var(--color-success)" },
          areaStyle: { opacity: 0.15, color: "var(--color-success)" },
        },
      ],
      legend: {
        bottom: 0,
        textStyle: { color: "var(--color-text-secondary)", fontSize: 11 },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: "var(--color-bg-elevated)",
        borderColor: "var(--color-border)",
        textStyle: { color: "var(--color-text-primary)" },
      },
    };
  }, [data]);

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

  if (state === "empty" || !data?.length) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 h-[280px] flex flex-col items-center justify-center text-text-muted text-sm",
          className
        )}
      >
        <span>Sin datos de tendencia</span>
      </div>
    );
  }

  return (
    <div className={cn("card-base p-4 md:p-6", className)}>
      <h3 className="text-sm font-medium text-text-primary mb-3">
        Tendencia (14 días)
      </h3>
      <div ref={chartRef} className="h-[240px] w-full" />
    </div>
  );
}
