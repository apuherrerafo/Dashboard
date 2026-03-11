"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  IconLayoutDashboard,
  IconAdCircle,
  IconChartFunnel,
  IconAlertTriangle,
  IconReport,
  IconSettings,
} from "@tabler/icons-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: IconLayoutDashboard },
  { href: "/ads", label: "Anuncios", icon: IconAdCircle },
  { href: "/funnel", label: "Embudo", icon: IconChartFunnel },
  { href: "/monitor", label: "Monitor", icon: IconAlertTriangle },
  { href: "/reports", label: "Reportes", icon: IconReport },
  { href: "/settings", label: "Ajustes", icon: IconSettings },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className={cn(
        "lg:hidden fixed bottom-0 left-0 right-0 z-30",
        "border-t border-border bg-bg-surface",
        "flex items-center justify-around h-14 px-2"
      )}
    >
      {navItems.map(({ href, label, icon: Icon }) => {
        const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-2 px-2 min-w-[56px] rounded-lg text-xs transition-colors",
              isActive ? "text-text-primary" : "text-text-muted"
            )}
          >
            <Icon size={22} stroke={1.5} />
            <span className="truncate max-w-[64px]">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
