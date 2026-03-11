import { z } from "zod";
import type { RawSheetRow, ColumnMapping } from "@/types/analytics";

/** Elimina sufijos de moneda del nombre de columna para matchear: "Importe gastado (PEN)" → "Importe gastado" */
function stripCurrencySuffix(header: string): string {
  return header.replace(/\s*\((?:(?:PEN|MXN|USD|COP|ARS|CLP|EUR|GBP))\)\s*$/i, "").trim();
}

/** Nombres de cabecera que reconocemos (minúsculas, sin acentos). Se aplica sobre header sin sufijo de moneda. */
const HEADER_ALIASES: Record<string, (keyof ColumnMapping)[]> = {
  date: ["date"],
  fecha: ["date"],
  campaign: ["campaignName"],
  "nombre de la campaña": ["campaignName"],
  campaña: ["campaignName"],
  campana: ["campaignName"],
  adset: ["adSetName"],
  "ad set": ["adSetName"],
  conjunto: ["adSetName"],
  ad: ["adName"],
  anuncio: ["adName"],
  "ad name": ["adName"],
  spend: ["spend"],
  "importe gastado": ["spend"],
  gasto: ["spend"],
  cost: ["spend"],
  coste: ["spend"],
  impressions: ["impressions"],
  impresiones: ["impressions"],
  imp: ["impressions"],
  clicks: ["clicks"],
  "clics en el enlace": ["clicks"],
  clics: ["clicks"],
  clic: ["clicks"],
  results: ["results"],
  resultados: ["results"],
  leads: ["results"],
  conversiones: ["results"],
  resulttype: ["resultType"],
  "result type": ["resultType"],
  "indicador de resultado": ["resultType"],
  platform: ["platform"],
  plataforma: ["platform"],
  frecuencia: ["frequency"],
  frequency: ["frequency"],
};

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .trim()
    .normalize("NFD")
    .replace(/\u0300-\u036f/g, "");
}

/**
 * Infiere el mapeo de columnas a partir de la primera fila (headers).
 * Quita sufijos de moneda (PEN), (USD), etc. del nombre antes de matchear.
 */
export function inferColumnMapping(headers: string[]): Partial<ColumnMapping> {
  const mapping: Partial<ColumnMapping> = {};
  headers.forEach((header, index) => {
    const cleaned = stripCurrencySuffix(header);
    const key = normalizeHeader(cleaned);
    for (const [alias, keys] of Object.entries(HEADER_ALIASES)) {
      if (key.includes(alias) || alias.includes(key)) {
        keys.forEach((k) => {
          (mapping as Record<string, string>)[k] = String(index);
        });
        break;
      }
    }
  });
  return mapping;
}

function getCell(row: string[], mapping: ColumnMapping, key: keyof ColumnMapping): string {
  const idx = mapping[key];
  if (idx === undefined || idx === "") return "";
  const i = parseInt(String(idx), 10);
  if (Number.isNaN(i)) return "";
  return row[i]?.trim() ?? "";
}

/**
 * Parsea número aceptando formato US (1,234.56), europeo (1.234,56),
 * prefijos de moneda (S/ 1234, $1,234.56) y valores no numéricos (-, N/A, vacío).
 */
export function parseNumber(value: string): number {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return 0;
  const lower = trimmed.toLowerCase();
  if (lower === "n/a" || lower === "-" || lower === "—" || lower === "na") return 0;
  let noSpaces = trimmed.replace(/\s/g, "");
  // Quitar prefijos de moneda: S/  S/.  $  USD  PEN  MXN  COP  etc.
  noSpaces = noSpaces.replace(/^[sS]\/\.?\s*/, "").replace(/^\$\s*/, "");
  noSpaces = noSpaces.replace(/^(?:USD|PEN|MXN|COP|ARS|CLP|EUR|GBP)\s*/i, "");
  const hasCommaDecimal = /,\d{1,2}$/.test(noSpaces) || /,\d+$/.test(noSpaces);
  const hasDotThousands = /\d{1,3}(\.\d{3})+(,\d+)?$/.test(noSpaces);
  let normalized: string;
  if (hasCommaDecimal && !hasDotThousands) {
    normalized = noSpaces.replace(/\./g, "").replace(",", ".");
  } else {
    normalized = noSpaces.replace(/,/g, "");
  }
  const n = parseFloat(normalized);
  return Number.isFinite(n) ? n : 0;
}

function parseNum(v: string): number {
  return parseNumber(v);
}

/**
 * Convierte filas crudas (array de arrays) en RawSheetRow[] usando el mapeo por índice.
 * mapping: clave = nombre de nuestro campo, valor = índice de columna (como string "0", "1", ...).
 */
export function parseRows(
  rows: string[][],
  mapping: ColumnMapping
): RawSheetRow[] {
  if (rows.length === 0) return [];
  const result: RawSheetRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!Array.isArray(row)) continue;
    const date = getCell(row, mapping, "date");
    const spend = parseNum(getCell(row, mapping, "spend"));
    const impressions = parseNum(getCell(row, mapping, "impressions"));
    const clicks = parseNum(getCell(row, mapping, "clicks"));
    const results = parseNum(getCell(row, mapping, "results"));
    const frequencyCell = getCell(row, mapping, "frequency");
    const frequency = frequencyCell ? parseNum(frequencyCell) : 0;
    const campaignName = getCell(row, mapping, "campaignName");
    const resultType = getCell(row, mapping, "resultType") || "Leads";
    result.push({
      date,
      campaignName: campaignName || "Sin nombre",
      adSetName: getCell(row, mapping, "adSetName"),
      adName: getCell(row, mapping, "adName"),
      platform: getCell(row, mapping, "platform") || "meta",
      spend,
      impressions,
      clicks,
      results,
      resultType,
      ctr: impressions ? (clicks / impressions) * 100 : 0,
      cpr: results ? spend / results : 0,
      frequency,
    });
  }
  return result;
}

/**
 * Convierte mapping inferido (índices como string) en ColumnMapping completo.
 * Si faltan columnas, usa índice vacío y el parser las tratará como vacío.
 */
export function toStrictMapping(partial: Partial<ColumnMapping>): ColumnMapping {
  const keys: (keyof ColumnMapping)[] = [
    "date",
    "campaignName",
    "adSetName",
    "adName",
    "spend",
    "impressions",
    "clicks",
    "results",
    "resultType",
    "platform",
    "frequency",
  ];
  const out = {} as ColumnMapping;
  keys.forEach((k) => {
    const v = partial[k];
    out[k] = typeof v === "string" ? v : "";
  });
  return out;
}

/**
 * Schema Zod para validar una fila de datos publicitarios (p. ej. Meta Ads).
 * No reemplaza RawSheetRow; se usa para validación opcional tras el parseo.
 */
export const advertisingRowSchema = z.object({
  campaignName: z.string(),
  spend: z.number().nonnegative(),
  results: z.number().nonnegative().optional(),
  costPerResult: z.number().nonnegative().optional(),
  impressions: z.number().nonnegative().optional(),
  reach: z.number().nonnegative().optional(),
  frequency: z.number().nonnegative().optional(),
  clicks: z.number().nonnegative().optional(),
  ctr: z.number().nonnegative().optional(),
  cpc: z.number().nonnegative().optional(),
});
