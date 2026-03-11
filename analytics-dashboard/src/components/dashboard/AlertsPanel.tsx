"use client";

import { useState } from "react";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
} from "@tabler/icons-react";
import type { Alert } from "@/types/analytics";
import { cn } from "@/lib/utils";

type AlertsPanelState = "loading" | "error" | "empty" | "populated";

interface AlertsPanelProps {
  alerts: Alert[] | null;
  state?: AlertsPanelState;
  onRetry?: () => void;
  className?: string;
}

const SEVERITY_ORDER: Alert["severity"][] = ["critical", "warning", "success", "info"];

const severityStyles: Record<Alert["severity"], string> = {
  critical: "border-danger/50 bg-danger/5 text-danger",
  warning: "border-warning/50 bg-warning/5 text-warning",
  success: "border-success/50 bg-success/5 text-success",
  info: "border-info/50 bg-info/5 text-info",
};

const severityIcons: Record<Alert["severity"], React.ComponentType<{ size?: number; className?: string }>> = {
  critical: IconAlertCircle,
  warning: IconAlertTriangle,
  success: IconCircleCheck,
  info: IconInfoCircle,
};

export function AlertsPanel({
  alerts,
  state = "populated",
  onRetry,
  className,
}: AlertsPanelProps) {
  const [showAll, setShowAll] = useState(false);

  if (state === "loading") {
    return (
      <div className={cn("card-base p-4 md:p-6", className)}>
        <div className="h-5 w-32 bg-bg-elevated rounded animate-pulse mb-4" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 bg-bg-elevated rounded-lg animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={cn("card-base p-4 md:p-6", className)}>
        <p className="text-text-secondary text-sm">Error al cargar alertas</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 text-sm text-info hover:underline"
          >
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (state === "empty" || !alerts?.length) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 flex flex-col items-center justify-center gap-2 text-center",
          className
        )}
      >
        <IconAlertCircle size={32} className="text-text-muted" />
        <p className="text-text-secondary text-sm">Sin alertas</p>
        <p className="text-text-muted text-xs">Todo en orden</p>
      </div>
    );
  }

  const visible = alerts.filter((a) => !a.dismissed);
  const sorted = [...visible].sort(
    (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity)
  );
  const maxVisible = 5;
  const toShow = showAll ? sorted : sorted.slice(0, maxVisible);
  const hasMore = sorted.length > maxVisible;

  return (
    <div className={cn("card-base p-4 md:p-6", className)}>
      <h3 className="text-sm font-medium text-text-primary mb-3">Alertas</h3>
      <ul className="space-y-2">
        {toShow.map((alert) => {
          const Icon = severityIcons[alert.severity];
          return (
            <li
              key={alert.id}
              className={cn(
                "border rounded-lg p-3 text-sm",
                severityStyles[alert.severity]
              )}
            >
              <div className="flex gap-2">
                {Icon && <Icon size={18} className="shrink-0 mt-0.5 opacity-90" />}
                <div className="min-w-0">
                  <p className="font-medium">{alert.title}</p>
                  <p className="text-text-secondary mt-0.5">{alert.description}</p>
                  <p className="text-xs mt-1.5 font-medium opacity-90">{alert.action}</p>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {hasMore && !showAll && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="mt-2 text-xs text-info hover:underline"
        >
          Ver todas ({sorted.length})
        </button>
      )}
    </div>
  );
}
