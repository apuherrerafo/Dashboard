import { mockDashboardData } from "@/lib/mock-data";
import { AdRankingTable } from "@/components/dashboard/AdRankingTable";

export default function AdsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-text-primary">Anuncios</h1>
      <AdRankingTable ads={mockDashboardData.ads} state="populated" />
    </div>
  );
}
