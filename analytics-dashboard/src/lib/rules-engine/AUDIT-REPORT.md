# Auditoría Motor de Reglas (15 reglas calibradas)

## Reglas implementadas

| Regla | AlertType | Condición | Severity |
|-------|-----------|-----------|----------|
| cpr_2x | cpr_spike | ad.cpr > adTargetCPR * 2 | critical |
| freq_critical | fatigue | ad.frequency > 4 | critical |
| zero_results_24h | pause | ad.results === 0 && ad.spend > minSpend | critical |
| budget_80_no_results | budget_burn | ad.spendRatio >= 0.8 && ad.results === 0 | critical |
| ctr_drop_30 | ctr_drop | ad.ctr < accountAvgCTR * 0.7 | warning |
| freq_warning | frequency_high | 3 <= ad.frequency < 4 | warning |
| cpr_rising_3d | cpr_rising_3d | sparkline últimos 3 ascendentes | warning |
| low_ctr | ctr_drop | ad.ctr < 0.5% | warning |
| high_cpm | high_cpm | ad CPM > getThresholds(currency).highCPM | warning |
| pacing_low | pacing_low | ad.spendRatio < 0.7 && active | warning |
| winner_scale | winner_detected | cpr < target*0.7 && results > avg*1.3 | success |
| roas_scale | scale | ad.roas >= 3 | success |
| best_day | best_day | mejor día en trendData | success |
| new_top_performer | new_top_performer | createdDaysAgo < 7 && rank === 1 | info |
| freq_normalized | freq_normalized | frequency < 2 && previousFrequency > 3.5 | info |

## Estructura

- **getThresholds(currency)** en `thresholds.ts`: highCPM (15 USD base), targetCPRDefault, zeroResultsMinSpend (200 USD base), lowCTRPercent (0.5), ctrDropRatio (0.7), freqWarningMin (3), freqCriticalMin (4), roasScaleMin (3). Multiplicadores: USD 1, MXN 17, PEN 3.7, COP 4000, ARS 900, CLP 850.
- **AdCreative** opcionales: targetCPR, dailyBudget, spendRatio, previousFrequency, createdDaysAgo.
- **AlertsPanel**: orden critical → warning → success → info; iconos por severity; máximo 5 visibles + "Ver todas (N)"; action destacado.

## Validación mock (esperado)

- Imagen Estática Oferta (freq 4.2) → freq_critical (fatigue).
- Banner Descuento 30% (0 leads, 4200 MXN) → zero_results_24h (pause); zeroResultsMinSpend MXN = 3400.
- Video Testimonial v3 (cpr 141, targetCPR 220) → winner_scale (winner_detected).
- Reel Producto Demo (freq 3.7) → freq_warning (frequency_high).
- HealthScore esperado 55–65.
