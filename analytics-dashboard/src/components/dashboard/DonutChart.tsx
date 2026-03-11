"use client";

import { useMemo, useEffect, useRef } from "react";
import * as echarts from "echarts";
import { cn } from "@/lib/utils";

export interface DonutSlice {
  name: string;
  value: number;
}

type DonutChartState = "loading" | "error" | "empty" | "populated";

interface DonutChartProps {
  data: DonutSlice[] | null;
  title?: string;
  state?: DonutChartState;
  onRetry?: () => void;
  className?: string;
}

const DEFAULT_COLORS = [
  "var(--color-info)",
  "var(--color-success)",
  "var(--color-warning)",
  "var(--color-danger)",
  "var(--color-chart-1)",
  "var(--color-chart-2)",
];

export function DonutChart({
  data,
  title = "Distribución",
  state = "populated",
  onRetry,
  className,
}: DonutChartProps) {
  const option = useMemo(() => {
    if (!data?.length) return null;
    const total = data.reduce((acc, d) => acc + d.value, 0);
    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: (params: { name: string; value: number; percent: number }) =>
          `${params.name}: ${params.value.toLocaleString()} (${params.percent.toFixed(1)}%)`,
        backgroundColor: "var(--color-bg-elevated)",
        borderColor: "var(--color-border)",
        textStyle: { color: "var(--color-text-primary)" },
      },
      legend: {
        orient: "vertical",
        right: 8,
        top: "center",
        textStyle: { color: "var(--color-text-secondary)", fontSize: 11 },
        formatter: (name: string) => {
          const item = data.find((d) => d.name === name);
          const pct = item && total > 0 ? ((item.value / total) * 100).toFixed(1) : "0";
          return `${name}  ${pct}%`;
        },
      },
      series: [
        {
          type: "pie",
          radius: ["45%", "70%"],
          center: ["40%", "50%"],
          avoidLabelOverlap: true,
          itemStyle: {
            borderColor: "var(--color-bg-base)",
            borderWidth: 1,
          },
          label: { show: false },
          labelLine: { show: false },
          data: data.map((d, i) => ({
            name: d.name,
            value: d.value,
            itemStyle: { color: DEFAULT_COLORS[i % DEFAULT_COLORS.length] },
          })),
        },
      ],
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
          "card-base p-4 md:p-6 h-[260px] animate-pulse flex items-center justify-center",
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

  if (state === "empty" || !data?.length) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 h-[260px] flex flex-col items-center justify-center text-text-muted text-sm",
          className
        )}
      >
        <span>Sin datos</span>
      </div>
    );
  }

  return (
    <div className={cn("card-base p-4 md:p-6", className)}>
      <h3 className="text-sm font-medium text-text-primary mb-3 tabular-nums font-mono">{title}</h3>
      <div ref={chartRef} className="h-[220px] w-full" />
    </div>
  );
}
