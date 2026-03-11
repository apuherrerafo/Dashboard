import type {
  RawSheetRow,
  DashboardData,
  AdCreative,
  KPIMetric,
  TrendDataPoint,
  Platform,
  AdScore,
  Currency,
} from "@/types/analytics";
import { evaluateRules } from "@/lib/rules-engine";

function toPlatform(s: string): Platform {
  const lower = s.toLowerCase();
  if (lower.includes("google") || lower === "gdn") return "google";
  if (lower.includes("tiktok")) return "tiktok";
  return "meta";
}

/**
 * Agrupa filas por anuncio (campaign + adSet + ad) y suma métricas.
 * Luego convierte a AdCreative[] con rank y score simplificados.
 */
export function rawRowsToDashboard(
  rows: RawSheetRow[],
  currency: Currency = "MXN",
  resultLabel = "Leads"
): DashboardData {
  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  if (rows.length === 0) {
    return emptyDashboard(now, thirtyDaysAgo, currency, resultLabel);
  }

  // Agrupar por clave de anuncio
  const key = (r: RawSheetRow) =>
    `${r.campaignName}|${r.adSetName}|${r.adName}`.trim() || "Sin nombre";
  const groups = new Map<
    string,
    { campaignName: string; adSetName: string; adName: string; platform: string; rows: RawSheetRow[] }
  >();
  for (const r of rows) {
    const k = key(r);
    if (!groups.has(k)) {
      groups.set(k, {
        campaignName: r.campaignName,
        adSetName: r.adSetName,
        adName: r.adName,
        platform: r.platform,
        rows: [],
      });
    }
    groups.get(k)!.rows.push(r);
  }

  const ads: AdCreative[] = [];
  let idx = 0;
  for (const [, g] of groups) {
    const rowsInAd = g.rows;
    const spend = rowsInAd.reduce((a, r) => a + r.spend, 0);
    const impressions = rowsInAd.reduce((a, r) => a + r.impressions, 0);
    const clicks = rowsInAd.reduce((a, r) => a + r.clicks, 0);
    const results = rowsInAd.reduce((a, r) => a + r.results, 0);
    const ctr = impressions ? (clicks / impressions) * 100 : 0;
    const cpr = results ? spend / results : 0;
    const freqValues = rowsInAd.map((r) => Number(r.frequency ?? 0)).filter((f) => f > 0);
    const avgFreq = freqValues.length > 0 ? freqValues.reduce((a, f) => a + f, 0) / freqValues.length : 0;
    const platform = toPlatform(rowsInAd[0]?.platform ?? g.platform ?? "meta");

    let score: AdScore = "neutral";
    if (results === 0 && spend > 0) score = "loser";
    else if (avgFreq >= 4) score = "fatigue";
    else if (cpr > 0 && cpr < 300 && ctr > 1.5) score = "winner";

    ads.push({
      id: `sheet-ad-${idx}`,
      name: g.adName || "Sin nombre",
      campaignName: g.campaignName,
      adSetName: g.adSetName,
      platform,
      status: results === 0 && spend > 500 ? "critical" : "active",
      spend,
      impressions,
      clicks,
      ctr,
      results,
      cpr,
      frequency: avgFreq,
      score,
      rank: 0,
      sparkline: (() => {
        const points = rowsInAd
          .slice(-7)
          .map((r) => (r.results ? r.spend / r.results : cpr));
        while (points.length < 7) points.unshift(cpr);
        return points.slice(-7);
      })(),
    });
    idx++;
  }

  // Ordenar por CPR (mejor primero) y asignar rank
  ads.sort((a, b) => (a.cpr || 999999) - (b.cpr || 999999));
  ads.forEach((ad, i) => {
    ad.rank = i + 1;
  });

  const totalSpend = ads.reduce((a, ad) => a + ad.spend, 0);
  const totalResults = ads.reduce((a, ad) => a + ad.results, 0);
  const totalImpressions = ads.reduce((a, ad) => a + ad.impressions, 0);
  const totalClicks = ads.reduce((a, ad) => a + ad.clicks, 0);
  const avgCtr = totalImpressions ? (totalClicks / totalImpressions) * 100 : 0;
  const avgCpr = totalResults ? totalSpend / totalResults : 0;

  const kpis: KPIMetric[] = [
    { id: "kpi-spend", label: "Gasto", value: totalSpend, previousValue: totalSpend * 0.9, format: "currency", trend: "neutral", trendIsPositive: false, sparklineData: [totalSpend * 0.85, totalSpend * 0.9, totalSpend], currency },
    { id: "kpi-leads", label: resultLabel, value: totalResults, previousValue: totalResults * 0.9, format: "number", trend: "neutral", trendIsPositive: true, sparklineData: [totalResults * 0.8, totalResults * 0.9, totalResults] },
    { id: "kpi-cpr", label: "CPR", value: Math.round(avgCpr), previousValue: Math.round(avgCpr), format: "currency", trend: "neutral", trendIsPositive: false, sparklineData: [avgCpr, avgCpr, avgCpr], currency },
    { id: "kpi-ctr", label: "CTR", value: Math.round(avgCtr * 10) / 10, previousValue: Math.round(avgCtr * 10) / 10, format: "percentage", trend: "neutral", trendIsPositive: false, sparklineData: [avgCtr, avgCtr, avgCtr] },
    { id: "kpi-reach", label: "Alcance", value: totalImpressions, previousValue: totalImpressions, format: "number", trend: "neutral", trendIsPositive: true, sparklineData: [totalImpressions, totalImpressions, totalImpressions] },
    { id: "kpi-freq", label: "Frecuencia", value: totalImpressions && totalImpressions > 0 ? Math.round((ads.reduce((a, ad) => a + ad.frequency * ad.impressions, 0) / totalImpressions) * 10) / 10 : 0, previousValue: 0, format: "number", trend: "neutral", trendIsPositive: false, sparklineData: [0, 0, 0] },
  ];

  const byDate = new Map<string, { spend: number; results: number; impressions: number; clicks: number }>();
  for (const r of rows) {
    const d = r.date?.slice(0, 10) || "";
    if (!d) continue;
    const cur = byDate.get(d) ?? { spend: 0, results: 0, impressions: 0, clicks: 0 };
    cur.spend += r.spend;
    cur.results += r.results;
    cur.impressions += r.impressions;
    cur.clicks += r.clicks;
    byDate.set(d, cur);
  }
  const sortedDates = [...byDate.keys()].sort();
  const trendData: TrendDataPoint[] = sortedDates.slice(-14).map((date) => {
    const v = byDate.get(date)!;
    return {
      date,
      spend: v.spend,
      results: v.results,
      cpr: v.results ? v.spend / v.results : 0,
      ctr: v.impressions ? (v.clicks / v.impressions) * 100 : 0,
      impressions: v.impressions,
    };
  });

  const { alerts, healthScore } = evaluateRules({
    ads,
    kpis,
    trendData,
    currency,
    resultLabel,
  });

  return {
    accountId: "sheet",
    lastUpdated: now,
    dateRange: { from: thirtyDaysAgo, to: now },
    platform: "meta",
    currency,
    resultLabel,
    kpis,
    ads,
    funnel: [],
    alerts,
    healthScore,
    trendData,
    campaignBreakdown: [],
  };
}

function emptyDashboard(
  now: Date,
  from: Date,
  currency: Currency,
  resultLabel: string
): DashboardData {
  return {
    accountId: "sheet",
    lastUpdated: now,
    dateRange: { from, to: now },
    platform: "meta",
    currency,
    resultLabel,
    kpis: [],
    ads: [],
    funnel: [],
    alerts: [],
    healthScore: 0,
    trendData: [],
    campaignBreakdown: [],
  };
}
