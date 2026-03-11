"use client";

import Link from "next/link";
import { IconCalendar, IconUser, IconTable, IconTableOff } from "@tabler/icons-react";
import { useSheetContext } from "@/contexts/SheetContext";

export function Header() {
  const { sheetId } = useSheetContext();
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-bg-surface/80">
      <div className="flex h-14 items-center gap-4 px-4 md:px-6">
        <div className="flex flex-1 items-center gap-2 text-text-secondary text-sm">
          <IconCalendar size={18} />
          <span>Últimos 30 días</span>
        </div>
        <div className="flex items-center gap-2 text-text-muted text-sm">
          <IconUser size={18} />
          <span>Cliente</span>
        </div>
        <Link href="/settings" className="flex items-center gap-2 text-sm">
          {sheetId ? (
            <>
              <IconTable size={18} className="text-success" />
              <span className="hidden sm:inline text-success">Sheet conectado</span>
            </>
          ) : (
            <>
              <IconTableOff size={18} className="text-text-muted" />
              <span className="hidden sm:inline text-text-muted">Conectar Sheet</span>
            </>
          )}
        </Link>
      </div>
    </header>
  );
}
