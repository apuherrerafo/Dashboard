/**
 * Detecta dominio de datos mediante LLM (Vercel AI SDK).
 * Solo recibe headers + hasta 5 filas de muestra — nunca el dataset completo.
 */

import { generateObject } from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import type { Currency, DetectedSchema } from "@/types/analytics";
import { detectPlatform, detectCurrencyFromHeaders } from "./platform-detector";
import { selectWidgets } from "./widget-selector";

const detectedSchemaSchema = z.object({
  domain: z.enum([
    "advertising",
    "sales",
    "clients",
    "finance",
    "inventory",
    "operations",
    "mixed",
    "unknown",
  ]),
  language: z.enum(["es", "en", "pt", "mixed"]),
  resultLabel: z.string().nullable(),
  confidence: z.number().min(0).max(1),
  columnMapping: z.record(z.string(), z.string()).optional(),
  suggestedWidgets: z.array(z.string()).optional(),
  warnings: z.array(z.string()).optional(),
});

export type DetectDomainInput = {
  headers: string[];
  sampleRows: string[][];
};

/**
 * Llama al LLM con headers + muestra de filas y devuelve un DetectedSchema.
 * Si confidence < 0.6, domain será 'unknown' y suggestedWidgets incluirá 'ColumnMapper'.
 */
export async function detectDomain(input: DetectDomainInput): Promise<DetectedSchema> {
  const { headers, sampleRows } = input;
  const platformResult = detectPlatform(headers);
  const currencyFromHeaders = detectCurrencyFromHeaders(headers);
  const currency: Currency | null =
    (currencyFromHeaders === "MXN" || currencyFromHeaders === "USD" || currencyFromHeaders === "PEN" ||
     currencyFromHeaders === "COP" || currencyFromHeaders === "ARS" || currencyFromHeaders === "CLP")
      ? currencyFromHeaders
      : null;

  const sampleForPrompt = sampleRows.slice(0, 5).map((row) => row.join("\t"));
  const prompt = `You are classifying a spreadsheet for an analytics dashboard.

COLUMN HEADERS: ${headers.join(" | ")}

SAMPLE ROWS (tab-separated, first row is header):
${sampleForPrompt.join("\n")}

TASK: Return a JSON object with exactly these fields:
- domain: one of advertising, sales, clients, finance, inventory, operations, mixed, unknown. Use "advertising" when you see campaign/ad spend/impressions/clicks/results (Meta Ads, Google Ads, TikTok Ads).
- language: es, en, pt, or mixed
- resultLabel: string or null (e.g. "Mensajes de WhatsApp iniciados", "Leads", "Compras")
- confidence: number between 0 and 1 (use 0.85-0.95 for clear ad/sales data)
- columnMapping: object mapping our field names to column index as string, e.g. {"campaignName":"0","spend":"1","results":"2","impressions":"5","clicks":"8"}
- suggestedWidgets: array of strings, e.g. ["KPICard:spend","KPICard:results","KPICard:cpr","AdRankingTable","AlertsPanel","HealthScore","TrendChart"]
- warnings: array of strings (optional, for missing columns or ambiguities)`;

  let output: z.infer<typeof detectedSchemaSchema>;
  try {
    const result = await generateObject({
      model: anthropic("claude-sonnet-4-5"),
      system: "You are a data classifier. Output only valid JSON matching the requested schema. For advertising data (campaigns, spend, impressions, clicks, results) set domain=advertising and confidence between 0.8 and 1. Use Spanish column names when the headers are in Spanish.",
      prompt,
      schema: detectedSchemaSchema,
    });
    output = result.object as z.infer<typeof detectedSchemaSchema>;
  } catch (err) {
    if (typeof process !== "undefined" && process.env.NODE_ENV !== "production") {
      console.error("[domain-detector] LLM error:", err);
    }
    return fallbackSchema(headers, platformResult.platform, platformResult.language, currency);
  }

  const confidence = output.confidence ?? 0.5;
  const domain = (confidence < 0.6 ? "unknown" : output.domain) as DetectedSchema["domain"];
  const suggestedWidgets = (output.suggestedWidgets ?? []).filter((w): w is DetectedSchema["suggestedWidgets"][number] =>
    typeof w === "string"
  ) as DetectedSchema["suggestedWidgets"];
  if (domain === "unknown") {
    suggestedWidgets.length = 0;
    suggestedWidgets.push("ColumnMapper");
  }

  const columnMappingEntries = output.columnMapping
    ? Object.entries(output.columnMapping).map(([k, v]) => [k, String(v)])
    : [];
  const columnMapping = Object.fromEntries(columnMappingEntries) as Partial<DetectedSchema["columnMapping"]>;

  const schema: DetectedSchema = {
    domain,
    platform: platformResult.platform,
    language: output.language ?? platformResult.language,
    currency,
    resultLabel: output.resultLabel ?? null,
    confidence,
    columnMapping,
    availableColumns: [...headers],
    suggestedWidgets,
    warnings: output.warnings ?? [],
  };

  return { ...schema, suggestedWidgets: selectWidgets(schema) };
}

function fallbackSchema(
  headers: string[],
  platform: DetectedSchema["platform"],
  language: DetectedSchema["language"],
  currency: Currency | null
): DetectedSchema {
  return {
    domain: "unknown",
    platform,
    language,
    currency,
    resultLabel: null,
    confidence: 0.4,
    columnMapping: {},
    availableColumns: headers,
    suggestedWidgets: ["ColumnMapper"],
    warnings: ["No se pudo clasificar con confianza. Ajusta el mapeo manualmente."],
  };
}
