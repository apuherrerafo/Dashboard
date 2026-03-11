/**
 * Google Sheets API v4 — lectura con API key (hojas públicas o "cualquier persona con el enlace").
 * Requiere GOOGLE_API_KEY en .env.local
 */

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";

export function getSheetIdFromUrl(url: string): string | null {
  const trimmed = url.trim();
  // https://docs.google.com/spreadsheets/d/SHEET_ID/edit...
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

export async function fetchSheetValues(
  sheetId: string,
  range: string,
  apiKey: string
): Promise<string[][]> {
  if (process.env.DEBUG_SHEETS === "1") {
    console.log("[sheets/client] sheetId:", sheetId);
    console.log("[sheets/client] range:", range);
    console.log("[sheets/client] apiKey present:", !!apiKey);
  }
  const encodedRange = encodeURIComponent(range);
  const res = await fetch(
    `${SHEETS_API}/${sheetId}/values/${encodedRange}?key=${apiKey}`,
    { next: { revalidate: 0 } }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } }).error?.message ??
        `Sheets API error: ${res.status}`
    );
  }
  const data = (await res.json()) as { values?: string[][] };
  return data.values ?? [];
}
