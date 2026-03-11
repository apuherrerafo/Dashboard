import { NextResponse } from "next/server";
import { getSheetIdFromUrl, fetchSheetValues } from "@/lib/sheets/client";
import {
  inferColumnMapping,
  toStrictMapping,
  parseRows,
} from "@/lib/sheets/parser";
import { rawRowsToDashboard } from "@/lib/sheets/to-dashboard";
import { detectCurrencyFromHeaders } from "@/lib/interpreter/platform-detector";
import type { Currency } from "@/types/analytics";

const API_KEY = process.env.GOOGLE_API_KEY;

export async function POST(request: Request) {
  if (!API_KEY) {
    return NextResponse.json(
      { error: "GOOGLE_API_KEY no configurada. Añádela en .env.local" },
      { status: 500 }
    );
  }

  let body: { url?: string; sheetId?: string; range?: string; action?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Body JSON inválido" }, { status: 400 });
  }

  const url = body.url?.trim();
  const sheetId = body.sheetId ?? (url ? getSheetIdFromUrl(url) : null);
  if (!sheetId) {
    return NextResponse.json(
      { error: "Falta url o sheetId válido (ej: https://docs.google.com/spreadsheets/d/ID/edit)" },
      { status: 400 }
    );
  }

  const range = body.range ?? "Hoja1"; // "Sheet1" si tu hoja está en inglés
  const action = body.action ?? "data";

  try {
    if (process.env.DEBUG_SHEETS === "1") {
      console.log("[api/sheets] action:", action, "sheetId:", sheetId, "range:", range);
    }
    const raw = await fetchSheetValues(sheetId, range, API_KEY);
    if (raw.length === 0) {
      return NextResponse.json({
        ok: true,
        preview: [],
        mapping: {},
        data: rawRowsToDashboard([], "MXN", "Leads"),
      });
    }

    const headers = raw[0].map((h) => h?.trim() ?? "");
    const currencyFromHeader = detectCurrencyFromHeaders(headers);
    const currency: Currency =
      currencyFromHeader === "MXN" ||
      currencyFromHeader === "USD" ||
      currencyFromHeader === "PEN" ||
      currencyFromHeader === "COP" ||
      currencyFromHeader === "ARS" ||
      currencyFromHeader === "CLP"
        ? currencyFromHeader
        : "MXN";

    const partialMapping = inferColumnMapping(headers);
    const mapping = toStrictMapping(partialMapping);
    const dataRows = raw.slice(1);
    const parsed = parseRows(dataRows, mapping);

    const resultLabel =
      parsed.length > 0
        ? (() => {
            const counts = new Map<string, number>();
            for (const r of parsed) {
              const v = (r.resultType || "").trim() || "Leads";
              counts.set(v, (counts.get(v) ?? 0) + 1);
            }
            let max = 0;
            let label = "Leads";
            for (const [v, c] of counts) {
              if (c > max) {
                max = c;
                label = v;
              }
            }
            return label;
          })()
        : "Leads";

    if (action === "preview") {
      return NextResponse.json({
        ok: true,
        sheetId,
        preview: raw.slice(0, 11),
        headers,
        mapping: partialMapping,
        rowCount: dataRows.length,
      });
    }

    const dashboard = rawRowsToDashboard(parsed, currency, resultLabel);
    return NextResponse.json({
      ok: true,
      sheetId,
      data: dashboard,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al leer la hoja";
    if (process.env.DEBUG_SHEETS === "1") {
      console.error("[api/sheets] error:", message, err);
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
