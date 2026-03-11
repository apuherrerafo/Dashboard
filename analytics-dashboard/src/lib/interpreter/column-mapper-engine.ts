/**
 * Motor de mapeo de columnas: reconcilia el mapping sugerido por el LLM
 * con la confirmación del usuario. Sin llamadas a LLM aquí.
 */

import type { ColumnMapping, DetectedSchema } from "@/types/analytics";

export type MapperDecision = "apply" | "suggest" | "manual";

/**
 * Decide cómo usar el columnMapping del schema según la confianza.
 */
export function getMapperDecision(schema: DetectedSchema): MapperDecision {
  const { confidence, columnMapping } = schema;
  const hasMapping = columnMapping && Object.keys(columnMapping).length > 0;

  if (confidence >= 0.8 && hasMapping) return "apply";
  if (confidence >= 0.6 && hasMapping) return "suggest";
  return "manual";
}

/**
 * Aplica el columnMapping del schema (índices como string) al estado del mapper.
 * Si decision === 'apply' se usa directo; si 'suggest' se pre-llenan sugerencias.
 */
export function mergeSuggestedMapping(
  current: Partial<ColumnMapping>,
  suggested: Partial<ColumnMapping>,
  decision: MapperDecision
): Partial<ColumnMapping> {
  if (decision === "manual") return current;
  if (decision === "apply") return { ...suggested, ...current };
  return { ...suggested, ...current };
}

/**
 * Convierte mapeo por nombre de columna (header) a mapeo por índice para ColumnMapping.
 * headers = ['Fecha', 'Campaña', 'Gasto']; mappingByHeader = { date: 'Fecha', spend: 'Gasto' }
 * → { date: '0', campaignName: '1', spend: '2' }
 */
export function headersToColumnMapping(
  headers: string[],
  mappingByHeader: Partial<Record<keyof ColumnMapping, string>>
): Partial<ColumnMapping> {
  const normalizedHeaders = headers.map((h) => h.toLowerCase().trim());
  const result: Partial<ColumnMapping> = {};

  for (const [ourKey, headerName] of Object.entries(mappingByHeader)) {
    if (!headerName) continue;
    const idx = normalizedHeaders.indexOf(headerName.toLowerCase().trim());
    if (idx !== -1) (result as Record<string, string>)[ourKey] = String(idx);
  }
  return result;
}
