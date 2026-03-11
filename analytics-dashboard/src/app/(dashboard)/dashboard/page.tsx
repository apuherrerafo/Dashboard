"use client";

import { useSheetContext } from "@/contexts/SheetContext";
import { DashboardContent } from "@/components/dashboard/DashboardContent";
import { DynamicDashboard } from "@/components/dashboard/DynamicDashboard";

export default function DashboardPage() {
  const { detectedSchema } = useSheetContext();
  if (detectedSchema) {
    return <DynamicDashboard schema={detectedSchema} />;
  }
  return <DashboardContent />;
}
