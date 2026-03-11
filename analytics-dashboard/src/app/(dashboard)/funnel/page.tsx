"use client";

import { useSheetContext } from "@/contexts/SheetContext";
import { mockDashboardData } from "@/lib/mock-data";
import { ConversionFunnel } from "@/components/dashboard/ConversionFunnel";

export default function FunnelPage() {
  const { dashboardData } = useSheetContext();
  const data = dashboardData ?? mockDashboardData;
  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-text-primary">Embudo</h1>
      <p className="text-text-secondary text-sm">
        Embudo de conversión por etapas.
      </p>
      <ConversionFunnel
        steps={data.funnel.length > 0 ? data.funnel : null}
        state={data.funnel.length > 0 ? "populated" : "empty"}
      />
    </div>
  );
}
