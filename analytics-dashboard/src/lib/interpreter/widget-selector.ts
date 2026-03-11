/**
 * Selección determinista de widgets a partir del DetectedSchema.
 * Lógica pura, sin LLM.
 */

import type { DetectedSchema, WidgetType } from "@/types/analytics";

const ADVERTISING_WIDGETS: WidgetType[] = [
  "KPICard:spend",
  "KPICard:results",
  "KPICard:cpr",
  "AdRankingTable",
  "AlertsPanel",
  "HealthScore",
];
const ADVERTISING_OPTIONAL: WidgetType[] = ["TrendChart", "ConversionFunnel", "ScatterPlot"];

const SALES_WIDGETS: WidgetType[] = [
  "KPICard:totalRevenue",
  "KPICard:avgTicket",
  "SalesTable",
  "TrendChart",
];
const SALES_OPTIONAL: WidgetType[] = [
  "DonutChart:byCategory",
  "DonutChart:bySeller",
  "DonutChart:byChannel",
];

/**
 * Dado un DetectedSchema (p. ej. del domain-detector), devuelve la lista final
 * de widgets a renderizar.
 */
export function selectWidgets(schema: DetectedSchema): WidgetType[] {
  const { domain, suggestedWidgets, confidence } = schema;
  const out = new Set<WidgetType>();

  if (confidence < 0.6) {
    return ["ColumnMapper"];
  }

  if (suggestedWidgets.length > 0) {
    suggestedWidgets.forEach((w) => out.add(w));
  }

  switch (domain) {
    case "advertising":
      ADVERTISING_WIDGETS.forEach((w) => out.add(w));
      ADVERTISING_OPTIONAL.forEach((w) => out.add(w));
      break;
    case "sales":
      SALES_WIDGETS.forEach((w) => out.add(w));
      SALES_OPTIONAL.forEach((w) => out.add(w));
      break;
    case "clients":
      out.add("ClientsTable");
      out.add("KPICard:totalRevenue");
      break;
    case "finance":
      out.add("KPICard:totalRevenue");
      out.add("TrendChart");
      break;
    case "inventory":
      out.add("DonutChart:byCategory");
      break;
    case "operations":
      out.add("TrendChart");
      break;
    case "mixed":
      out.add("TrendChart");
      out.add("AlertsPanel");
      break;
    case "unknown":
      return ["ColumnMapper"];
    default:
      break;
  }

  return Array.from(out);
}

/**
 * Indica si el schema sugiere múltiples fechas (para habilitar TrendChart).
 */
export function hasMultipleDates(availableColumns: string[]): boolean {
  const dateLike = ["date", "fecha", "day", "día", "month", "mes", "week", "semana"];
  const normalized = availableColumns.map((c) => c.toLowerCase().trim());
  return dateLike.some((d) => normalized.some((c) => c.includes(d)));
}

/**
 * Indica si hay columnas de etapas para ConversionFunnel.
 */
export function hasFunnelSteps(availableColumns: string[]): boolean {
  const stepLike = ["stage", "etapa", "step", "paso", "funnel", "embudo", "conversion", "conversión"];
  const normalized = availableColumns.map((c) => c.toLowerCase().trim());
  return stepLike.some((s) => normalized.some((c) => c.includes(s)));
}
