# HANDOVER — Analytics Dashboard SaaS

Estado dinámico del proyecto. Actualizar después de cada fase.

---

## Decisiones tomadas

- **Next.js:** Por fijar tras create-next-app (15+ o 16).
- **Tailwind:** v4 CSS-first con @theme en globals.css; sin tailwind.config.js.
- **shadcn:** Base UI (no Radix), estilo Zinc, CSS variables.
- **Proyecto:** Inicializado en raíz de DashboardsProject.

---

## Esquema de datos

- Fuente única de verdad: `src/types/analytics.ts`
- Tipos: Platform, Currency, Severity, AdScore, TrendDir, KPIMetric, AdCreative, FunnelStep, Alert, TrendDataPoint, CampaignBreakdown, DashboardData, RawSheetRow, ColumnMapping.

---

## Tareas activas / pendientes

- [ ] Paso 1 — .cursorrules y HANDOVER.md (este archivo)
- [ ] Paso 2 — Verificación versiones + create-next-app + dependencias
- [ ] Pasos 3–18 según plan

---

## Historial de cambios por fase

- **Fase 0 (inicio):** Creación de .cursorrules y HANDOVER.md.
