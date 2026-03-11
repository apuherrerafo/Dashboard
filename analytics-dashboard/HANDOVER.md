# HANDOVER — Analytics Dashboard SaaS

Estado dinámico del proyecto. Actualizar después de cada fase.

---

## Decisiones tomadas

- **Next.js:** 16.1.6 (create-next-app@latest).
- **Tailwind:** v4 CSS-first con @theme en globals.css; sin tailwind.config.js.
- **Proyecto:** Carpeta `analytics-dashboard` dentro de DashboardsProject.
- **TanStack Table:** v8 (estable; v9 aún en alpha).
- **Iconos Tabler:** Embudo → `IconChartFunnel` (no IconFunnel).
- **Gráficas:** ECharts core (echarts) directamente; sin echarts-for-react.

---

## Esquema de datos

- Fuente única de verdad: `src/types/analytics.ts`
- Tipos: Platform, Currency, Severity, AdScore, TrendDir, KPIMetric, AdCreative, FunnelStep, Alert, TrendDataPoint, CampaignBreakdown, DashboardData, RawSheetRow, ColumnMapping. Motor de Interpretación: DataDomain, AdPlatform, DetectedSchema, WidgetType.

---

## Tareas activas / pendientes

- [x] Paso 1 — .cursorrules y HANDOVER.md
- [x] Paso 2 — Verificación versiones + create-next-app + dependencias
- [x] Pasos 3–18 — Fase 1 completada
- [x] Continuación (plan 10 mar 2026): Geist Mono, shadcn/ui, Visx, AI SDK, Zod, excel-zod, @react-pdf/renderer, .cursor/rules (5 agentes .mdc), Motor de Interpretación (interpreter/), DynamicDashboard, SheetConnector con detección, ConversionFunnel, DonutChart, ScatterPlot
- [ ] Fase 2 pendiente: Reports (PDF), ColumnMapper UI, persistencia Supabase del mapping
- [x] Motor de reglas (11 mar 2026): src/lib/rules-engine (evaluateRules sobre ads/KPIs/trendData → Alert[] + healthScore), integrado en rawRowsToDashboard
- [x] Prueba flujo completo CSV real (10 mar 2026): API Gemini verificada, script test-interpreter (Meta Ads + Lista Clientes en MOCK), parser ajustado, validación tsc/build/lint OK

---

## Historial de cambios por fase

- **Fase 0:** .cursorrules, HANDOVER, Next.js 16.1.6, Tailwind v4, React 19.2, dependencias.
- **Fase 1 (completada):** Tipos en `src/types/analytics.ts`, mock data narrativo, globals.css OKLCH, fuentes Switzer + Geist Mono, layout dashboard (Sidebar, Header, MobileNav), KPICard (motion + sparkline SVG), AlertsPanel, HealthScore, TrendChart (ECharts), AdRankingTable (TanStack Table v8), página dashboard y rutas ads/funnel/monitor/reports/settings. Redirect `/` → `/dashboard`. Build y lint en verde.
- **Continuación (10 mar 2026):** Geist Mono ya en layout. shadcn/ui v2 instalado (components.json + tokens en globals.css sin sobrescribir OKLCH). Dependencias: @visx/visx, ai, @ai-sdk/anthropic, zod, excel-zod, @react-pdf/renderer, class-variance-authority. .cursor/rules/ con 5 agentes .mdc (architect, ui, data, validator, rules-engine). Tipos Motor de Interpretación en analytics.ts. src/lib/interpreter/: platform-detector, domain-detector (generateObject + Claude sonnet-4-5), widget-selector, column-mapper-engine. API /api/sheets/detect. SheetContext con detectedSchema. SheetConnector: flujo URL → preview → detect → confirmar / ajustar → dashboard. DynamicDashboard por suggestedWidgets. ConversionFunnel, DonutChart, ScatterPlot (ECharts). Página funnel usa ConversionFunnel. Build y tsc en verde.
- **LLM → Claude (11 mar 2026):** domain-detector usa @ai-sdk/anthropic con modelo `claude-sonnet-4-5`; @ai-sdk/google desinstalado. Variable de entorno: `ANTHROPIC_API_KEY`. Fallback al error de API (credits/billing) igual que antes. `/api/sheets/detect` tiene `maxDuration = 30` para evitar timeout en Vercel.
- **Prueba flujo CSV real (10 mar 2026):** API key Gemini (antes): variable `GOOGLE_GENERATIVE_AI_API_KEY` (Context7/@ai-sdk/google). Tests: script temporal `scripts/test-interpreter.ts` (eliminado al cierre); con cuota Gemini agotada (429) se usó fallback y modo `TEST_INTERPRETER_MOCK=1` para probar Meta Ads y Lista de Clientes (domain sales → KPICard:totalRevenue, SalesTable, DonutChart:bySeller, etc.). Parser: moneda detectada desde header `(PEN)`/`(USD)` etc. con `stripCurrencySuffix` y `detectCurrencyFromHeaders`; `parseNumber()` para formato US y europeo; alias en español (nombre de la campaña, importe gastado, indicador de resultado, etc.); resultLabel desde valor más frecuente de columna resultado; `advertisingRowSchema` en parser.ts. Tipos: Currency ampliado (PEN, COP, ARS, CLP); KPICard acepta Currency. Motor de reglas implementado. Próximo bloque: Reports (PDF) o ColumnMapper UI.

- **Motor de reglas (11 mar 2026):** src/lib/rules-engine: evaluateRules(input) recibe ads, kpis, trendData, currency, resultLabel; reglas: fatigue (freq ≥ 4), frequency_high (3–4), pause (sin resultados + spend > 500), winner_detected (score winner), cpr_spike (CPR promedio > 400), ctr_drop (CTR < 1%); healthScore 0–100 con penalizaciones por alertas. Integrado en rawRowsToDashboard.
- **15 reglas calibradas (misma sesión):** getThresholds(currency) en thresholds.ts (highCPM, zeroResultsMinSpend, targetCPRDefault, etc.) con multiplicadores USD/MXN/PEN/COP/ARS/CLP. Reglas: cpr_2x, freq_critical, zero_results_24h, budget_80_no_results (critical); ctr_drop_30, freq_warning, cpr_rising_3d, low_ctr, high_cpm, pacing_low (warning); winner_scale, roas_scale, best_day (success); new_top_performer, freq_normalized (info). AdCreative opcionales: targetCPR, dailyBudget, spendRatio, previousFrequency, createdDaysAgo. AlertsPanel: orden por severity, iconos Tabler, máx. 5 + "Ver todas", action destacado.
- **Debug Google Sheets con datos reales:** docs/SHEETS-DEBUG.md con pasos de diagnóstico (reproducir error, curl test a Sheets API) y uso de `DEBUG_SHEETS=1` para logs en client y API. Parser: parseNumber() ampliado para "S/ 1234", "$1,234.56", "-", "N/A", "—"; eliminado alias erróneo "coste por resultados"→results; "frecuencia"/"frequency" mapean a columna frequency; ColumnMapping.frequency opcional; parseRows itera desde i=0 (no saltar primera fila) y protege con Array.isArray(row); campaignName vacío → "Sin nombre". Estado: listo para probar con Sheet JHL; verificar en local y luego deploy.
- **Deploy Vercel (11 mar 2026):** vercel.json con `installCommand: "npm install --legacy-peer-deps"`. .gitignore ya incluye `.env*`. Proyecto existente en equipo: **dashboard-jhl** (dashboard-jhl.vercel.app). Para desplegar: desde `analytics-dashboard` ejecutar `vercel link` (elegir equipo y proyecto dashboard-jhl si aplica), añadir en Vercel → Settings → Environment Variables para **Production**: `GOOGLE_API_KEY`, `ANTHROPIC_API_KEY`, luego `vercel --prod`. Si el repo es raíz DashboardsProject, en Vercel configurar Root Directory = `analytics-dashboard`.

---

## Verificación

- `npx tsc --noEmit` — OK
- `npm run build` — OK
- `npm run lint` — OK (0 errors, 0 warnings)

## Cómo ejecutar

```bash
cd analytics-dashboard
npm run dev
```

Abrir http://localhost:3000 (redirige a /dashboard).
