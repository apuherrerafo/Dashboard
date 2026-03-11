/**
 * Thresholds por moneda (benchmarks Meta Ads 2025–2026).
 * Base en USD; multiplicadores aproximados para otras monedas.
 */

import type { Currency } from "@/types/analytics";

export interface RuleThresholds {
  highCPM: number;
  targetCPRDefault: number;
  zeroResultsMinSpend: number;
  lowCTRPercent: number;
  ctrDropRatio: number;
  freqWarningMin: number;
  freqCriticalMin: number;
  roasScaleMin: number;
  budgetNoResultsRatio: number;
  pacingLowRatio: number;
}

const USD_BASE: RuleThresholds = {
  highCPM: 15,
  targetCPRDefault: 50,
  zeroResultsMinSpend: 200,
  lowCTRPercent: 0.5,
  ctrDropRatio: 0.7,
  freqWarningMin: 3,
  freqCriticalMin: 4,
  roasScaleMin: 3,
  budgetNoResultsRatio: 0.8,
  pacingLowRatio: 0.7,
};

const CURRENCY_MULTIPLIERS: Record<Currency, number> = {
  USD: 1,
  MXN: 17,
  PEN: 3.7,
  COP: 4000,
  ARS: 900,
  CLP: 850,
};

export function getThresholds(currency: Currency | null): RuleThresholds {
  const mult = currency ? CURRENCY_MULTIPLIERS[currency] ?? 1 : 1;
  return {
    highCPM: Math.round(USD_BASE.highCPM * mult),
    targetCPRDefault: Math.round(USD_BASE.targetCPRDefault * mult),
    zeroResultsMinSpend: Math.round(USD_BASE.zeroResultsMinSpend * mult),
    lowCTRPercent: USD_BASE.lowCTRPercent,
    ctrDropRatio: USD_BASE.ctrDropRatio,
    freqWarningMin: USD_BASE.freqWarningMin,
    freqCriticalMin: USD_BASE.freqCriticalMin,
    roasScaleMin: USD_BASE.roasScaleMin,
    budgetNoResultsRatio: USD_BASE.budgetNoResultsRatio,
    pacingLowRatio: USD_BASE.pacingLowRatio,
  };
}
