"use client";

import { useSheetContext } from "@/contexts/SheetContext";
import { mockDashboardData } from "@/lib/mock-data";
import type { DetectedSchema, WidgetType } from "@/types/analytics";
import { KPICard } from "@/components/dashboard/KPICard";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { HealthScore } from "@/components/dashboard/HealthScore";
import { TrendChart } from "@/components/dashboard/TrendChart";
import { AdRankingTable } from "@/components/dashboard/AdRankingTable";
import { ConversionFunnel } from "@/components/dashboard/ConversionFunnel";
import { DonutChart } from "@/components/dashboard/DonutChart";
import { ScatterPlot } from "@/components/dashboard/ScatterPlot";
import { cn } from "@/lib/utils";

interface DynamicDashboardProps {
  schema: DetectedSchema;
}

const WIDGET_LABELS: Partial<Record<WidgetType, string>> = {
  "ConversionFunnel": "Embudo de conversión",
  "DonutChart:byCategory": "Distribución por categoría",
  "DonutChart:byCampaign": "Distribución por campaña",
  "DonutChart:bySeller": "Distribución por vendedor",
  "DonutChart:byChannel": "Distribución por canal",
  "ScatterPlot": "Inversión vs resultados",
  "ColumnMapper": "Mapeo de columnas",
  "SalesTable": "Tabla de ventas",
  "ClientsTable": "Tabla de clientes",
};

export function DynamicDashboard({ schema }: DynamicDashboardProps) {
  const { dashboardData } = useSheetContext();
  const data = dashboardData ?? mockDashboardData;
  const widgets = schema.suggestedWidgets ?? [];
  const hasWarnings = schema.warnings.length > 0;

  const kpiWidgets = widgets.filter((w) => w.startsWith("KPICard:"));
  const filteredKpis =
    kpiWidgets.length > 0
      ? data.kpis.filter((k) => kpiWidgets.some((w) => w === `KPICard:${k.id}`))
      : data.kpis;
  const showKpis = filteredKpis.length > 0 ? filteredKpis : data.kpis.slice(0, 4);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Dashboard</h1>
        <p className="text-sm text-text-secondary mt-0.5">
          {schema.domain !== "unknown"
            ? `Dominio: ${schema.domain}${schema.resultLabel ? ` · ${schema.resultLabel}` : ""}`
            : "Datos desde tu hoja"}
        </p>
      </div>

      {hasWarnings && (
        <div
          className={cn(
            "rounded-lg border border-warning/50 bg-warning/10 px-3 py-2 text-sm text-text-secondary"
          )}
          role="alert"
        >
          <p className="font-medium text-warning mb-1">Avisos</p>
          <ul className="list-disc list-inside space-y-0.5">
            {schema.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {(widgets.length === 0 || showKpis.length > 0) && (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
          {showKpis.map((kpi) => (
            <KPICard key={kpi.id} data={kpi} state="populated" />
          ))}
        </section>
      )}

      {(widgets.length === 0 || widgets.includes("TrendChart")) && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
          <div className="lg:col-span-2">
            <TrendChart
              data={data.trendData.length > 0 ? data.trendData : null}
              state={data.trendData.length > 0 ? "populated" : "empty"}
            />
          </div>
          <div className="flex flex-col gap-3 md:gap-4">
            {(widgets.length === 0 || widgets.includes("HealthScore")) && (
              <HealthScore score={data.healthScore} state="populated" />
            )}
            {(widgets.length === 0 || widgets.includes("AlertsPanel")) && (
              <AlertsPanel
                alerts={data.alerts.length > 0 ? data.alerts : null}
                state={data.alerts.length > 0 ? "populated" : "empty"}
              />
            )}
          </div>
        </section>
      )}

      {(widgets.length === 0 || widgets.includes("AdRankingTable")) && (
        <section>
          <AdRankingTable
            ads={data.ads.length > 0 ? data.ads : null}
            state={data.ads.length > 0 ? "populated" : "empty"}
          />
        </section>
      )}

      {widgets.includes("ConversionFunnel") && (
        <ConversionFunnel
          steps={data.funnel.length > 0 ? data.funnel : null}
          state={data.funnel.length > 0 ? "populated" : "empty"}
        />
      )}
      {widgets.some((w) => w.startsWith("DonutChart:")) && (
        <DonutChart
          data={data.campaignBreakdown.map((c) => ({ name: c.campaignName, value: c.spend }))}
          title="Gasto por campaña"
          state={data.campaignBreakdown.length > 0 ? "populated" : "empty"}
        />
      )}
      {widgets.includes("ScatterPlot") && (
        <ScatterPlot
          points={data.ads.map((a) => ({
            id: a.id,
            name: a.name,
            x: a.spend,
            y: a.results,
            score: a.score,
            cpr: a.cpr,
          }))}
          xLabel="Gasto"
          yLabel="Resultados"
          state={data.ads.length > 0 ? "populated" : "empty"}
        />
      )}
      {widgets.includes("ColumnMapper") && (
        <PlaceholderWidget title={WIDGET_LABELS.ColumnMapper ?? "ColumnMapper"} />
      )}
    </div>
  );
}

function PlaceholderWidget({ title }: { title: string }) {
  return (
    <div className="card-base p-4">
      <p className="text-text-muted text-sm font-mono">{title} (próximamente)</p>
    </div>
  );
}
