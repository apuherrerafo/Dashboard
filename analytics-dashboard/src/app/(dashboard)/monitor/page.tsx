import { mockDashboardData } from "@/lib/mock-data";
import { AlertsPanel } from "@/components/dashboard/AlertsPanel";

export default function MonitorPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-text-primary">Monitor</h1>
      <AlertsPanel alerts={mockDashboardData.alerts} state="populated" />
    </div>
  );
}
