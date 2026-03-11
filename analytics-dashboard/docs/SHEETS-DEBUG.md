# Debug Google Sheets con datos reales

## TAREA 1 — Reproducir el error (diagnóstico)

1. `npm run dev`
2. Ir a **/settings** → pegar la URL de la Sheet JHL
3. Clic en **Conectar**
4. Capturar:
   - **UI**: mensaje de error en SheetConnector
   - **Browser**: DevTools → Network → request a `/api/sheets` o `/api/sheets/detect` → Response (status + body)
   - **Terminal**: logs de `next dev`

Anotar:
- HTTP status de la respuesta
- Mensaje de error exacto
- Paso donde falla: **preview** → **detect** → **confirm** → **data** → **dashboard**

## TAREA 2 — Test directo a la Sheets API

Reemplazar `SHEET_ID` y usar la key de `.env.local` (variable `GOOGLE_API_KEY`):

```bash
curl "https://sheets.googleapis.com/v4/spreadsheets/SHEET_ID/values/Hoja1!A1:L10?key=TU_GOOGLE_API_KEY"
```

- Si **falla** → problema de key o permisos de la Sheet (Sheet debe estar en "Cualquier persona con el enlace puede ver").
- Si **responde JSON** con `values` → el problema está en el código (parser o flujo).

## Logs temporales (solo diagnóstico)

Añadir en `.env.local`:

```
DEBUG_SHEETS=1
```

El servidor imprimirá en la terminal de `next dev`:

- `[sheets/client]` sheetId, range, apiKey present
- `[api/sheets]` action, sheetId, range
- `[api/sheets]` error + stack en catch

Quitar la variable o poner `DEBUG_SHEETS=0` antes del deploy.
