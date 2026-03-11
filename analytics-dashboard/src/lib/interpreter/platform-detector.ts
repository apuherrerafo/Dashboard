/**
 * Detección determinista de plataforma publicitaria por patrones de headers.
 * No llama al LLM.
 */

import type { AdPlatform } from "@/types/analytics";

const META_HEADERS = [
  "campaign name",
  "nombre de la campaña",
  "campaña",
  "ad set name",
  "conjunto de anuncios",
  "ad name",
  "nombre del anuncio",
  "amount spent",
  "importe gastado",
  "gasto",
  "impressions",
  "impresiones",
  "clicks",
  "clics",
  "clics en el enlace",
  "results",
  "resultados",
  "leads",
  "conversiones",
  "frequency",
  "frecuencia",
  "alcance",
  "reach",
  "indicador de resultado",
  "coste por resultados",
  "cost per result",
  "cpm",
  "cpc",
  "ctr",
  "tasa de clics",
];
const GOOGLE_HEADERS = [
  "campaign",
  "campaña",
  "clicks",
  "clics",
  "avg. cpc",
  "cpc promedio",
  "quality score",
  "puntuación de calidad",
  "conversions",
  "conversiones",
  "cost",
  "coste",
  "impressions",
  "impresiones",
];
const TIKTOK_HEADERS = [
  "ad name",
  "nombre del anuncio",
  "video views",
  "reproducciones",
  "video play actions",
  "spend",
  "gasto",
  "clicks",
  "impressions",
];
const SHOPIFY_HEADERS = [
  "order id",
  "id pedido",
  "financial status",
  "estado financiero",
  "lineitem name",
  "nombre producto",
  "total",
  "total sales",
];

const CURRENCY_SUFFIXES = ["(pen)", "(mxn)", "(usd)", "(cop)", "(ars)", "(clp)", "(eur)", "(gbp)"];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/\u0300-\u036f/g, "");
}

function countMatches(headersNormalized: string[], patterns: string[]): number {
  let count = 0;
  for (const h of headersNormalized) {
    for (const p of patterns) {
      if (h.includes(p) || p.includes(h)) count++;
    }
  }
  return count;
}

export interface PlatformDetectionResult {
  platform: AdPlatform;
  confidence: number;
  language: "es" | "en" | "pt" | "mixed";
}

export function detectPlatform(headers: string[]): PlatformDetectionResult {
  const normalized = headers.map(normalize);
  const metaScore = countMatches(normalized, META_HEADERS);
  const googleScore = countMatches(normalized, GOOGLE_HEADERS);
  const tiktokScore = countMatches(normalized, TIKTOK_HEADERS);
  const shopifyScore = countMatches(normalized, SHOPIFY_HEADERS);

  const maxScore = Math.max(metaScore, googleScore, tiktokScore, shopifyScore);
  const totalHeaders = headers.length;
  const confidence = totalHeaders > 0 ? Math.min(1, (maxScore * 0.4) / Math.max(1, totalHeaders) + 0.3) : 0;

  let platform: AdPlatform = "generic";
  if (metaScore >= googleScore && metaScore >= tiktokScore && metaScore >= shopifyScore && metaScore > 0) {
    platform = "meta_ads";
  } else if (googleScore >= metaScore && googleScore >= tiktokScore && googleScore >= shopifyScore && googleScore > 0) {
    platform = "google_ads";
  } else if (tiktokScore >= metaScore && tiktokScore >= googleScore && tiktokScore >= shopifyScore && tiktokScore > 0) {
    platform = "tiktok_ads";
  } else if (shopifyScore > 0 && shopifyScore >= metaScore && shopifyScore >= googleScore && shopifyScore >= tiktokScore) {
    platform = "shopify";
  }

  const hasEs = normalized.some((h) => h.includes("gasto") || h.includes("campaña") || h.includes("impresiones") || h.includes("clics"));
  const hasEn = normalized.some((h) => h.includes("spend") || h.includes("campaign") || h.includes("impressions") || h.includes("clicks"));
  const hasPt = normalized.some((h) => h.includes("gasto") || h.includes("campanha") || h.includes("impressões"));
  let language: "es" | "en" | "pt" | "mixed" = "en";
  if (hasEs && !hasEn && !hasPt) language = "es";
  else if (hasPt && !hasEs && !hasEn) language = "pt";
  else if ((hasEs && hasEn) || (hasEs && hasPt) || (hasEn && hasPt)) language = "mixed";

  return { platform, confidence, language };
}

export function detectCurrencyFromHeaders(headers: string[]): string | null {
  const normalized = headers.map(normalize).join(" ");
  for (const suffix of CURRENCY_SUFFIXES) {
    if (normalized.includes(normalize(suffix))) return suffix.replace(/[()]/g, "").toUpperCase();
  }
  return null;
}
