// Fuente única de verdad — todos los tipos del dominio analítico

export type Platform = "meta" | "google" | "tiktok" | "mixed";
export type Currency = "MXN" | "USD" | "PEN" | "COP" | "ARS" | "CLP";
export type Severity = "critical" | "warning" | "success" | "info";
export type AdScore = "winner" | "loser" | "neutral" | "fatigue";
export type TrendDir = "up" | "down" | "neutral";

export interface KPIMetric {
  id: string;
  label: string;
  value: number;
  previousValue: number;
  format: "currency" | "percentage" | "number" | "multiplier";
  trend: TrendDir;
  trendIsPositive: boolean;
  sparklineData: number[];
  target?: number;
  currency?: Currency;
}

export interface AdCreative {
  id: string;
  name: string;
  campaignName: string;
  adSetName: string;
  platform: Platform;
  status: "active" | "paused" | "warning" | "critical";
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  results: number;
  cpr: number;
  frequency: number;
  roas?: number;
  score: AdScore;
  rank: number;
  sparkline: number[];
  /** Optional: for cpr_2x / winner_scale rules */
  targetCPR?: number;
  /** Optional: for zero_results_24h / budget_80 / pacing_low */
  dailyBudget?: number;
  spendRatio?: number;
  /** Optional: for freq_normalized */
  previousFrequency?: number;
  /** Optional: for new_top_performer */
  createdDaysAgo?: number;
}

export interface FunnelStep {
  id: string;
  label: string;
  value: number;
  dropoffRate: number;
  color: string;
}

export type AlertType =
  | "fatigue"
  | "scale"
  | "pause"
  | "budget_burn"
  | "cpr_spike"
  | "ctr_drop"
  | "frequency_high"
  | "winner_detected"
  | "high_cpm"
  | "pacing_low"
  | "cpr_rising_3d"
  | "best_day"
  | "new_top_performer"
  | "freq_normalized";

export interface Alert {
  id: string;
  type: AlertType;
  severity: Severity;
  entityType: "campaign" | "adset" | "ad" | "account";
  entityId: string;
  entityName: string;
  title: string;
  description: string;
  action: string;
  metricValue?: number;
  metricThreshold?: number;
  timestamp: Date;
  dismissed: boolean;
}

export interface TrendDataPoint {
  date: string;
  spend: number;
  results: number;
  cpr: number;
  ctr: number;
  impressions: number;
}

export interface CampaignBreakdown {
  campaignName: string;
  spend: number;
  results: number;
  cpr: number;
  percentage: number;
}

export interface DashboardData {
  accountId: string;
  lastUpdated: Date;
  dateRange: { from: Date; to: Date };
  platform: Platform;
  currency: Currency;
  resultLabel: string;
  kpis: KPIMetric[];
  ads: AdCreative[];
  funnel: FunnelStep[];
  alerts: Alert[];
  healthScore: number;
  trendData: TrendDataPoint[];
  campaignBreakdown: CampaignBreakdown[];
}

export interface RawSheetRow {
  date: string;
  campaignName: string;
  adSetName: string;
  adName: string;
  platform: string;
  spend: number;
  impressions: number;
  clicks: number;
  results: number;
  resultType: string;
  [key: string]: string | number;
}

export interface ColumnMapping {
  date: string;
  campaignName: string;
  adSetName: string;
  adName: string;
  spend: string;
  impressions: string;
  clicks: string;
  results: string;
  resultType: string;
  platform?: string;
  /** Columna Frecuencia (Meta Ads); opcional */
  frequency?: string;
}

// ─── Motor de Interpretación Universal ─────────────────────────────────────
export type DataDomain =
  | "advertising"
  | "sales"
  | "clients"
  | "finance"
  | "inventory"
  | "operations"
  | "mixed"
  | "unknown";

export type AdPlatform =
  | "meta_ads"
  | "google_ads"
  | "tiktok_ads"
  | "shopify"
  | "generic";

export interface DetectedSchema {
  domain: DataDomain;
  platform: AdPlatform | null;
  language: "es" | "en" | "pt" | "mixed";
  currency: Currency | null;
  resultLabel: string | null;
  confidence: number;
  columnMapping: Partial<ColumnMapping>;
  availableColumns: string[];
  suggestedWidgets: WidgetType[];
  warnings: string[];
}

export type WidgetType =
  | "KPICard:spend"
  | "KPICard:results"
  | "KPICard:cpr"
  | "KPICard:ctr"
  | "KPICard:impressions"
  | "KPICard:frequency"
  | "KPICard:totalRevenue"
  | "KPICard:avgTicket"
  | "AdRankingTable"
  | "SalesTable"
  | "ClientsTable"
  | "ConversionFunnel"
  | "TrendChart"
  | "DonutChart:byCategory"
  | "DonutChart:byCampaign"
  | "DonutChart:bySeller"
  | "DonutChart:byChannel"
  | "ScatterPlot"
  | "AlertsPanel"
  | "HealthScore"
  | "ColumnMapper";
