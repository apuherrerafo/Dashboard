"use client";

import { useMemo, useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { FunnelStep } from "@/types/analytics";
import { cn } from "@/lib/utils";

type ConversionFunnelState = "loading" | "error" | "empty" | "populated";

interface ConversionFunnelProps {
  steps: FunnelStep[] | null;
  state?: ConversionFunnelState;
  onRetry?: () => void;
  className?: string;
}

export function ConversionFunnel({
  steps,
  state = "populated",
  onRetry,
  className,
}: ConversionFunnelProps) {
  const option = useMemo(() => {
    if (!steps?.length) return null;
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
      series: [
        {
          type: "funnel",
          left: "10%",
          width: "80%",
          minSize: "20%",
          maxSize: "100%",
          sort: "descending",
          gap: 4,
          label: {
            show: true,
            position: "inside",
            color: "var(--color-text-primary)",
            fontSize: 11,
            formatter: (params: { name: string; value: number; percent: number }) =>
              `${params.name}\n${params.value.toLocaleString()} (${params.percent.toFixed(0)}%)`,
          },
          labelLine: { show: false },
          itemStyle: {
            borderColor: "var(--color-bg-base)",
            borderWidth: 1,
          },
          data: steps.map((s) => ({
            name: s.label,
            value: s.value,
            itemStyle: { color: s.color },
          })),
        },
      ],
    };
  }, [steps]);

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
        <p className="text-text-secondary text-sm">Error al cargar embudo</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="mt-2 text-sm text-info hover:underline">
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (state === "empty" || !steps?.length) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 h-[280px] flex flex-col items-center justify-center text-text-muted text-sm",
          className
        )}
      >
        <span>Sin datos de embudo</span>
      </div>
    );
  }

  return (
    <div className={cn("card-base p-4 md:p-6", className)}>
      <h3 className="text-sm font-medium text-text-primary mb-3 tabular-nums font-mono">
        Embudo de conversión
      </h3>
      <div ref={chartRef} className="h-[240px] w-full" />
    </div>
  );
}
