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

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col w-56 border-r border-border bg-bg-surface",
        "fixed left-0 top-0 bottom-0 z-30"
      )}
    >
      <div className="p-4 border-b border-border">
        <span className="font-semibold text-text-primary">Analytics</span>
      </div>
      <nav className="flex-1 p-3 gap-1 flex flex-col">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-bg-elevated text-text-primary"
                  : "text-text-secondary hover:bg-bg-elevated hover:text-text-primary"
              )}
            >
              <Icon size={20} stroke={1.5} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
