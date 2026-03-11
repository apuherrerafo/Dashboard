import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import { SheetProvider } from "@/contexts/SheetContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Analytics Dashboard",
  description: "Dashboard de métricas para campañas publicitarias",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className={`${geistMono.variable} antialiased`}>
        <TooltipProvider>
          <SheetProvider>{children}</SheetProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
