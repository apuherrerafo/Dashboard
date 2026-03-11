"use client";

import { useEffect, useState } from "react";
import { useSpring } from "motion/react";
import { IconHeartbeat } from "@tabler/icons-react";
import { cn } from "@/lib/utils";

type HealthScoreState = "loading" | "error" | "empty" | "populated";

interface HealthScoreProps {
  score: number | null;
  state?: HealthScoreState;
  onRetry?: () => void;
  className?: string;
}

function scoreColor(score: number): string {
  if (score >= 70) return "var(--color-success)";
  if (score >= 40) return "var(--color-warning)";
  return "var(--color-danger)";
}

export function HealthScore({
  score,
  state = "populated",
  onRetry,
  className,
}: HealthScoreProps) {
  const spring = useSpring(0, { stiffness: 50, damping: 25 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (score !== null) spring.set(score);
  }, [score, spring]);

  useEffect(() => {
    const unsub = spring.on("change", (v) => setDisplay(Math.round(v)));
    return unsub;
  }, [spring]);

  if (state === "loading") {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 animate-pulse flex flex-col gap-3",
          className
        )}
      >
        <div className="h-4 w-24 bg-bg-elevated rounded" />
        <div className="h-10 w-16 bg-bg-elevated rounded font-mono" />
        <div className="h-2 w-full bg-bg-elevated rounded-full" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className={cn("card-base p-4 md:p-6", className)}>
        <p className="text-text-secondary text-sm">Error</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="text-sm text-info hover:underline"
          >
            Reintentar
          </button>
        )}
      </div>
    );
  }

  if (state === "empty" || score === null) {
    return (
      <div
        className={cn(
          "card-base p-4 md:p-6 flex flex-col items-center gap-2 text-text-muted text-sm",
          className
        )}
      >
        <IconHeartbeat size={28} />
        <span>Sin datos</span>
      </div>
    );
  }

  const color = scoreColor(score);

  return (
    <div className={cn("card-base p-4 md:p-6 flex flex-col gap-3", className)}>
      <div className="flex items-center gap-2">
        <IconHeartbeat size={20} className="text-text-secondary" />
        <span className="text-sm font-medium text-text-primary">
          Health Score
        </span>
      </div>
      <p className="tabular-nums font-mono text-2xl text-text-primary">
        {display}/100
      </p>
      <div className="h-2 w-full rounded-full bg-bg-elevated overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(100, Math.max(0, display))}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}
