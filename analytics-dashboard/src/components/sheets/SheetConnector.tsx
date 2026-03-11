"use client";

import { useState } from "react";
import { IconLink, IconCheck, IconAlertCircle } from "@tabler/icons-react";
import { useSheetContext } from "@/contexts/SheetContext";
import { cn } from "@/lib/utils";
import type { DetectedSchema } from "@/types/analytics";

type Step = "connect" | "confirm" | "connected";

export function SheetConnector() {
  const { sheetId, setSheetId, setDashboardData, setDetectedSchema, clearSheet } = useSheetContext();
  const [url, setUrl] = useState("");
  const [sheetRange, setSheetRange] = useState("Hoja1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("connect");
  const [pendingSheetId, setPendingSheetId] = useState<string | null>(null);
  const [detectionResult, setDetectionResult] = useState<DetectedSchema | null>(null);

  const handleConnect = async () => {
    if (!url.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const range = sheetRange.trim() || "Hoja1";
      const previewRes = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim(), action: "preview", range }),
      });
      const previewJson = await previewRes.json();
      if (!previewRes.ok) {
        setError(previewJson.error ?? "Error al conectar");
        setLoading(false);
        return;
      }
      if (!previewJson.ok || !previewJson.headers || !Array.isArray(previewJson.preview)) {
        setError("Respuesta de vista previa inválida");
        setLoading(false);
        return;
      }
      setPendingSheetId(previewJson.sheetId ?? null);

      const detectRes = await fetch("/api/sheets/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headers: previewJson.headers,
          sampleRows: previewJson.preview.slice(1, 6).map((row: unknown[]) => (row ?? []).map((c) => String(c ?? ""))),
        }),
      });
      const detectJson = await detectRes.json();
      if (!detectRes.ok) {
        setDetectionResult(null);
        setStep("confirm");
        setLoading(false);
        return;
      }
      setDetectionResult(detectJson as DetectedSchema);
      setStep("confirm");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de red");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmAndDashboard = async () => {
    if (!pendingSheetId || !url.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetId: pendingSheetId,
          action: "data",
          range: sheetRange.trim() || "Hoja1",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Error al cargar datos");
        return;
      }
      if (json.ok && json.data) {
        setSheetId(pendingSheetId);
        setDashboardData(json.data);
        if (detectionResult) setDetectedSchema(detectionResult);
        setStep("connected");
        setPendingSheetId(null);
        setDetectionResult(null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error de red");
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustMapping = () => {
    setStep("connect");
    setDetectionResult(null);
    setPendingSheetId(null);
  };

  const handleDisconnect = () => {
    clearSheet();
    setUrl("");
    setError(null);
    setStep("connect");
    setPendingSheetId(null);
    setDetectionResult(null);
  };

  if (sheetId) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <span className="flex items-center gap-1.5 text-success">
          <IconCheck size={16} />
          Sheet conectado
        </span>
        <button
          type="button"
          onClick={handleDisconnect}
          className="text-text-muted hover:text-text-primary text-xs underline"
        >
          Desconectar
        </button>
      </div>
    );
  }

  if (step === "confirm" && detectionResult) {
    const d = detectionResult;
    const summary = [
      d.domain !== "unknown" ? `Dominio: ${d.domain}` : null,
      d.platform ? `Plataforma: ${d.platform}` : null,
      d.language ? `Idioma: ${d.language}` : null,
      d.currency ? `Moneda: ${d.currency}` : null,
      d.resultLabel ? `Resultado: ${d.resultLabel}` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-text-secondary">
          Detecté: {summary || "Datos genéricos"}
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleConfirmAndDashboard}
            disabled={loading}
            className={cn(
              "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium",
              "bg-success text-bg-base hover:bg-success/90 disabled:opacity-50"
            )}
          >
            <IconCheck size={18} />
            {loading ? "Cargando…" : "Confirmar y ver dashboard"}
          </button>
          <button
            type="button"
            onClick={handleAdjustMapping}
            className="rounded-lg border border-border bg-bg-surface px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated"
          >
            Ajustar mapeo
          </button>
        </div>
        {error && (
          <p className="flex items-center gap-1.5 text-danger text-xs">
            <IconAlertCircle size={14} />
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-text-secondary mb-1">
            URL de Google Sheet
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/..."
            className={cn(
              "w-full rounded-lg border border-border bg-bg-surface px-3 py-2",
              "text-text-primary text-sm placeholder:text-text-muted",
              "focus:outline-none focus:ring-2 focus:ring-info/50"
            )}
          />
        </div>
        <button
          type="button"
          onClick={handleConnect}
          disabled={loading || !url.trim()}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium",
            "bg-info text-bg-base hover:bg-info/90 disabled:opacity-50 disabled:pointer-events-none"
          )}
        >
          <IconLink size={18} />
          {loading ? "Conectando…" : "Conectar"}
        </button>
      </div>
      {error && (
        <p className="flex items-center gap-1.5 text-danger text-xs">
          <IconAlertCircle size={14} />
          {error}
        </p>
      )}
      <div className="flex gap-4 flex-wrap items-center">
        <label className="flex items-center gap-2 text-text-muted text-xs">
          Nombre de pestaña:
          <input
            type="text"
            value={sheetRange}
            onChange={(e) => setSheetRange(e.target.value)}
            placeholder="Hoja1 o Sheet1"
            className="w-24 rounded border border-border bg-bg-surface px-2 py-1 text-text-primary text-xs"
          />
        </label>
      </div>
      <p className="text-text-muted text-xs">
        La hoja debe tener permisos &quot;Cualquier persona con el enlace puede ver&quot;. 
        Columnas sugeridas: Fecha, Campaña, Conjunto, Anuncio, Gasto, Impresiones, Clics, Resultados.
      </p>
    </div>
  );
}
