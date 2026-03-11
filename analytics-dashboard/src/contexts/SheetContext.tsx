"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { DashboardData, DetectedSchema } from "@/types/analytics";

const STORAGE_KEY = "analytics-sheet-id";

type SheetContextValue = {
  sheetId: string | null;
  dashboardData: DashboardData | null;
  detectedSchema: DetectedSchema | null;
  setSheetId: (id: string | null) => void;
  setDashboardData: (data: DashboardData | null) => void;
  setDetectedSchema: (schema: DetectedSchema | null) => void;
  clearSheet: () => void;
  refetchSheet: () => Promise<void>;
};

const SheetContext = createContext<SheetContextValue | null>(null);

export function SheetProvider({ children }: { children: ReactNode }) {
  const [sheetId, setSheetIdState] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(STORAGE_KEY);
  });
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [detectedSchema, setDetectedSchema] = useState<DetectedSchema | null>(null);

  const setSheetId = useCallback((id: string | null) => {
    setSheetIdState(id);
    if (typeof window !== "undefined") {
      if (id) localStorage.setItem(STORAGE_KEY, id);
      else localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const clearSheet = useCallback(() => {
    setSheetIdState(null);
    setDashboardData(null);
    setDetectedSchema(null);
    if (typeof window !== "undefined") localStorage.removeItem(STORAGE_KEY);
  }, []);

  const refetchSheet = useCallback(async () => {
    if (!sheetId) return;
    try {
      const res = await fetch("/api/sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sheetId, action: "data", range: "Hoja1" }),
      });
      const json = await res.json();
      if (json.ok && json.data) setDashboardData(json.data);
    } catch {
      // ignore
    }
  }, [sheetId]);

  useEffect(() => {
    if (!sheetId || dashboardData) return;
    const id = setTimeout(() => {
      void refetchSheet();
    }, 0);
    return () => clearTimeout(id);
  }, [sheetId, dashboardData, refetchSheet]);

  const value = useMemo<SheetContextValue>(
    () => ({
      sheetId,
      dashboardData,
      detectedSchema,
      setSheetId,
      setDashboardData,
      setDetectedSchema,
      clearSheet,
      refetchSheet,
    }),
    [sheetId, dashboardData, detectedSchema, setSheetId, clearSheet, refetchSheet]
  );

  return (
    <SheetContext.Provider value={value}>{children}</SheetContext.Provider>
  );
}

export function useSheetContext() {
  const ctx = useContext(SheetContext);
  if (!ctx) throw new Error("useSheetContext must be used within SheetProvider");
  return ctx;
}
