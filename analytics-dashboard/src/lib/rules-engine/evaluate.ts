/**
 * Motor de reglas: 15 reglas calibradas con benchmarks Meta Ads 2025–2026.
 * Thresholds por moneda vía getThresholds().
 */

import type { Alert, AdCreative, TrendDataPoint } from "@/types/analytics";
import type { RulesEngineInput, RulesEngineOutput } from "./types";
import { getThresholds } from "./thresholds";

const now = () => new Date();

function makeAlert(
  type: Alert["type"],
  severity: Alert["severity"],
  entityType: Alert["entityType"],
  entityId: string,
  entityName: string,
  title: string,
  description: string,
  action: string,
  metricValue?: number,
  metricThreshold?: number
): Alert {
  return {
    id: `rule-${entityId}-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    severity,
    entityType,
    entityId,
    entityName,
    title,
    description,
    action,
    metricValue,
    metricThreshold,
    timestamp: now(),
    dismissed: false,
  };
}

function adCPM(ad: AdCreative): number {
  if (ad.impressions <= 0) return 0;
  return (ad.spend / ad.impressions) * 1000;
}

/** CPR subiendo 3 días consecutivos (sparkline últimos 3 valores) */
function isCprRising3d(ad: AdCreative): boolean {
  const s = ad.sparkline?.filter((v) => v > 0) ?? [];
  if (s.length < 3) return false;
  const last3 = s.slice(-3);
  return last3[0] < last3[1] && last3[1] < last3[2];
}

/** Mejor día de la semana por resultados en trendData */
function bestDayFromTrend(trendData: TrendDataPoint[]): { day: string; pctAboveAvg: number } | null {
  if (trendData.length < 3) return null;
  const byDay: Record<number, { results: number; count: number }> = {};
  let totalResults = 0;
  for (const p of trendData) {
    const d = new Date(p.date).getDay();
    if (!byDay[d]) byDay[d] = { results: 0, count: 0 };
    byDay[d].results += p.results;
    byDay[d].count += 1;
    totalResults += p.results;
  }
  const avg = totalResults / trendData.length;
  const dayNames = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  let best: { day: string; pctAboveAvg: number } | null = null;
  for (const [d, v] of Object.entries(byDay)) {
    const dayIdx = Number(d);
    const dayAvg = v.results / v.count;
    if (avg > 0 && dayAvg > avg * 1.2) {
      const pct = ((dayAvg - avg) / avg) * 100;
      if (!best || pct > best.pctAboveAvg) best = { day: dayNames[dayIdx], pctAboveAvg: pct };
    }
  }
  return best;
}

export function evaluateRules(input: RulesEngineInput): RulesEngineOutput {
  const { ads, trendData, currency, resultLabel } = input;
  const alerts: Alert[] = [];
  const th = getThresholds(currency ?? null);

  const totalSpend = ads.reduce((a, ad) => a + ad.spend, 0);
  const totalResults = ads.reduce((a, ad) => a + ad.results, 0);
  const totalImpressions = ads.reduce((a, ad) => a + ad.impressions, 0);
  const totalClicks = ads.reduce((a, ad) => a + ad.clicks, 0);
  const accountAvgCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
  const avgCpr = totalResults > 0 ? totalSpend / totalResults : 0;
  const accountAvgResults = ads.length > 0 ? totalResults / ads.length : 0;
  const targetCPR = th.targetCPRDefault;

  // —— CRÍTICAS ——
  for (const ad of ads) {
    const entityId = ad.id;
    const entityName = ad.name || ad.campaignName || "Sin nombre";

    const adTargetCPR = ad.targetCPR ?? targetCPR;

    // cpr_2x — CPR más del doble del objetivo
    if (ad.results > 0 && adTargetCPR > 0 && ad.cpr > adTargetCPR * 2) {
      alerts.push(
        makeAlert(
          "cpr_spike",
          "critical",
          "ad",
          entityId,
          entityName,
          "CPR crítico",
          "El costo por resultado duplica el objetivo.",
          "Pausar o revisar creatividad urgente.",
          ad.cpr,
          adTargetCPR * 2
        )
      );
    }

    // freq_critical — Frecuencia > 4.0
    if (ad.frequency > th.freqCriticalMin) {
      alerts.push(
        makeAlert(
          "fatigue",
          "critical",
          "ad",
          entityId,
          entityName,
          "Frecuencia crítica",
          `Audiencia saturada — frecuencia ${ad.frequency.toFixed(1)}`,
          "Pausar anuncio o refrescar creatividad.",
          ad.frequency,
          th.freqCriticalMin
        )
      );
    }

    // zero_results_24h — Cero resultados con gasto significativo
    const minSpendZero = ad.dailyBudget != null ? ad.dailyBudget * 0.3 : th.zeroResultsMinSpend;
    if (ad.results === 0 && ad.spend > minSpendZero) {
      alerts.push(
        makeAlert(
          "pause",
          "critical",
          "ad",
          entityId,
          entityName,
          "Sin resultados con gasto activo",
          `Gastó ${ad.spend.toLocaleString()} sin ningún ${resultLabel}`,
          "Pausar inmediatamente.",
          ad.spend,
          0
        )
      );
    }

    // budget_80_no_results — 80% del presupuesto sin resultados (solo si tenemos spendRatio)
    if (
      ad.spendRatio != null &&
      ad.spendRatio >= th.budgetNoResultsRatio &&
      ad.results === 0
    ) {
      alerts.push(
        makeAlert(
          "budget_burn",
          "critical",
          "ad",
          entityId,
          entityName,
          "Presupuesto agotándose sin conversiones",
          "80% del presupuesto consumido sin resultados",
          "Pausar y revisar segmentación.",
          ad.spendRatio,
          th.budgetNoResultsRatio
        )
      );
    }

    // —— WARNINGS ——
    // ctr_drop_30 — CTR < 70% del promedio cuenta
    if (accountAvgCTR > 0 && ad.ctr < accountAvgCTR * th.ctrDropRatio && ad.impressions > 500) {
      alerts.push(
        makeAlert(
          "ctr_drop",
          "warning",
          "ad",
          entityId,
          entityName,
          "CTR por debajo del promedio",
          `CTR ${ad.ctr.toFixed(1)}% vs promedio ${accountAvgCTR.toFixed(1)}%`,
          "Revisar creatividad y copy.",
          ad.ctr,
          accountAvgCTR * th.ctrDropRatio
        )
      );
    }

    // freq_warning — Frecuencia 3.0–4.0
    if (ad.frequency >= th.freqWarningMin && ad.frequency < th.freqCriticalMin) {
      alerts.push(
        makeAlert(
          "frequency_high",
          "warning",
          "ad",
          entityId,
          entityName,
          "Frecuencia elevada",
          `Frecuencia ${ad.frequency.toFixed(1)} — entrando en zona de fatigue`,
          "Monitorear y preparar creatividad nueva.",
          ad.frequency,
          th.freqWarningMin
        )
      );
    }

    // cpr_rising_3d
    if (isCprRising3d(ad) && ad.results > 0) {
      alerts.push(
        makeAlert(
          "cpr_rising_3d",
          "warning",
          "ad",
          entityId,
          entityName,
          "CPR en tendencia alcista",
          "El CPR aumentó los últimos 3 días",
          "Revisar antes de que doble el objetivo.",
          ad.cpr
        )
      );
    }

    // low_ctr — CTR < 0.5%
    if (ad.ctr < th.lowCTRPercent && ad.impressions > 1000) {
      alerts.push(
        makeAlert(
          "ctr_drop",
          "warning",
          "ad",
          entityId,
          entityName,
          "CTR muy bajo",
          `CTR de ${ad.ctr.toFixed(1)}% indica poca relevancia`,
          "Mejorar creatividad o segmentación.",
          ad.ctr,
          th.lowCTRPercent
        )
      );
    }

    // high_cpm
    const cpm = adCPM(ad);
    if (cpm > th.highCPM && ad.impressions > 1000) {
      alerts.push(
        makeAlert(
          "high_cpm",
          "warning",
          "ad",
          entityId,
          entityName,
          "CPM elevado",
          `CPM de ${Math.round(cpm)} por encima del benchmark`,
          "Revisar audiencia o puja.",
          cpm,
          th.highCPM
        )
      );
    }

    // pacing_low — Gasto < 70% del esperado (solo si tenemos spendRatio)
    if (
      ad.spendRatio != null &&
      ad.spendRatio < th.pacingLowRatio &&
      ad.status === "active"
    ) {
      const pct = Math.round(ad.spendRatio * 100);
      alerts.push(
        makeAlert(
          "pacing_low",
          "warning",
          "ad",
          entityId,
          entityName,
          "Entrega lenta",
          `Solo gastó el ${pct}% del presupuesto esperado`,
          "Revisar restricciones de entrega o puja.",
          ad.spendRatio,
          th.pacingLowRatio
        )
      );
    }

    // —— OPORTUNIDADES (success) ——
    // winner_scale — CPR < 70% objetivo y resultados > 130% promedio cuenta (o score winner sin target)
    if (
      adTargetCPR > 0 &&
      ad.cpr < adTargetCPR * 0.7 &&
      ad.results > accountAvgResults * 1.3 &&
      ad.results > 0
    ) {
      alerts.push(
        makeAlert(
          "winner_detected",
          "success",
          "ad",
          entityId,
          entityName,
          "Ganador — listo para escalar",
          `CPR ${Math.round(ad.cpr)} — 30% mejor que objetivo`,
          "Aumentar presupuesto 20-30%.",
          ad.cpr,
          adTargetCPR * 0.7
        )
      );
    }

    // roas_scale — ROAS > 3 (si disponible)
    if (ad.roas != null && ad.roas >= th.roasScaleMin) {
      alerts.push(
        makeAlert(
          "scale",
          "success",
          "ad",
          entityId,
          entityName,
          "ROAS excelente — escalar",
          `ROAS de ${ad.roas.toFixed(1)}x sostenido`,
          "Duplicar presupuesto gradualmente.",
          ad.roas,
          th.roasScaleMin
        )
      );
    }

    // —— INFORMATIVAS (info) ——
    // new_top_performer — Anuncio nuevo (createdDaysAgo < 7) y rank 1
    if (ad.createdDaysAgo != null && ad.createdDaysAgo < 7 && ad.rank === 1) {
      alerts.push(
        makeAlert(
          "new_top_performer",
          "info",
          "ad",
          entityId,
          entityName,
          "Nuevo anuncio lidera",
          "Anuncio nuevo con mejor CPR de la cuenta",
          "Asignarle más presupuesto.",
          ad.cpr
        )
      );
    }

    // freq_normalized — Frecuencia bajó después de estar alta
    if (
      ad.previousFrequency != null &&
      ad.frequency < 2.0 &&
      ad.previousFrequency > 3.5
    ) {
      alerts.push(
        makeAlert(
          "freq_normalized",
          "info",
          "ad",
          entityId,
          entityName,
          "Frecuencia normalizada",
          "La frecuencia bajó a niveles saludables",
          "Puede reactivarse si fue pausado.",
          ad.frequency,
          ad.previousFrequency
        )
      );
    }
  }

  // best_day — a nivel cuenta
  const bestDay = bestDayFromTrend(trendData);
  if (bestDay) {
    alerts.push(
      makeAlert(
        "best_day",
        "success",
        "account",
        "sheet-account",
        "Cuenta",
        "Mejor día detectado",
        `${bestDay.day} tiene ${bestDay.pctAboveAvg.toFixed(0)}% más resultados que el promedio`,
        "Concentrar presupuesto en este día.",
        bestDay.pctAboveAvg
      )
    );
  }

  // Fallback: winner por score cuando no se disparó winner_scale (ej. sin targetCPR)
  for (const ad of ads) {
    const hasWinnerAlert = alerts.some(
      (a) => a.entityId === ad.id && (a.type === "winner_detected" || a.type === "scale")
    );
    if (ad.score === "winner" && !hasWinnerAlert) {
      alerts.push(
        makeAlert(
          "winner_detected",
          "success",
          "ad",
          ad.id,
          ad.name || ad.campaignName || "Sin nombre",
          "CPR bajo objetivo, escalar",
          `Anuncio ganador con CPR ${Math.round(ad.cpr)}.`,
          "Escalar presupuesto de forma gradual.",
          ad.cpr
        )
      );
    }
  }

  // —— Health score 0–100 ——
  let healthScore = 50;
  if (totalResults > 0) healthScore += 15;
  else if (totalSpend > 0) healthScore -= 20;
  if (avgCpr > 0 && avgCpr < targetCPR * 1.5) healthScore += 15;
  else if (avgCpr > targetCPR * 2) healthScore -= 15;
  if (accountAvgCTR > 1) healthScore += 10;
  else if (accountAvgCTR > 0 && accountAvgCTR < 0.5) healthScore -= 10;
  const criticalCount = alerts.filter((a) => a.severity === "critical").length;
  const warningCount = alerts.filter((a) => a.severity === "warning").length;
  const successCount = alerts.filter((a) => a.severity === "success").length;
  healthScore -= criticalCount * 8;
  healthScore -= warningCount * 3;
  healthScore += Math.min(successCount * 2, 10);
  healthScore = Math.min(100, Math.max(0, Math.round(healthScore)));

  return { alerts, healthScore };
}
