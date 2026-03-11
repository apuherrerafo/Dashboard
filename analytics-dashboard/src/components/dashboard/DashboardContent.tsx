"use client";

import { useSheetContext } from "@/contexts/SheetContext";
import { mockDashboardData } from "@/lib/mock-data";
import { KPICard } from "@/components/dashboard/KPICard";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";
import { HealthScore } from "@/components/dashboard/HealthScore";
import { TrendChart } from "@/components/dashboard/TrendChart";
import { AdRankingTable } from "@/components/dashboard/AdRankingTable";

export function DashboardContent() {
  const { dashboardData } = useSheetContext();
  const data = dashboardData ?? mockDashboardData;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-text-primary">Dashboard</h1>
        <p className="text-sm text-text-secondary mt-0.5">
          {data.accountId === "sheet"
            ? "Datos desde tu Google Sheet"
            : "Digital Flow Agency · Meta Ads · Últimos 30 días"}
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">
        {data.kpis.map((kpi) => (
          <KPICard key={kpi.id} data={kpi} state="populated" />
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
        <div className="lg:col-span-2">
          <TrendChart
            data={data.trendData.length > 0 ? data.trendData : null}
            state={data.trendData.length > 0 ? "populated" : "empty"}
          />
        </div>
        <div className="flex flex-col gap-3 md:gap-4">
          <HealthScore score={data.healthScore} state="populated" />
          <AlertsPanel
            alerts={data.alerts.length > 0 ? data.alerts : null}
            state={data.alerts.length > 0 ? "populated" : "empty"}
          />
        </div>
      </section>

      <section>
        <AdRankingTable
          ads={data.ads.length > 0 ? data.ads : null}
          state={data.ads.length > 0 ? "populated" : "empty"}
        />
      </section>
    </div>
  );
}
