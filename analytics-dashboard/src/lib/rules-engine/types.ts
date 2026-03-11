/**
 * Tipos para el motor de reglas.
 * Las reglas se evalúan sobre DashboardData (o sus partes) y producen Alert[] + healthScore.
 */

import type { Alert, AlertType, Severity, AdCreative, KPIMetric, TrendDataPoint, Currency } from "@/types/analytics";

export interface RulesEngineInput {
  ads: AdCreative[];
  kpis: KPIMetric[];
  trendData: TrendDataPoint[];
  currency: Currency | null;
  resultLabel: string;
}

export interface RulesEngineOutput {
  alerts: Alert[];
  healthScore: number;
}

export type { Alert, AlertType, Severity };
