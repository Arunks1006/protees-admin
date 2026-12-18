import { Suspense } from "react";
import type { Metadata } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";
import { AdminShell } from "@/components/admin-shell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminProvider } from "@/lib/admin-store";

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Protees Admin | Store Console",
  description: "Protees Premium Polo admin console — dashboard metrics, product catalog management, and store settings.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${instrument.variable} ${manrope.variable} h-full antialiased`}>
      <body suppressHydrationWarning className="min-h-full font-sans">
        <TooltipProvider>
          <Suspense fallback={<div className="min-h-screen bg-[#fafafa]" />}>
            <AdminProvider>
              <AdminShell>{children}</AdminShell>
            </AdminProvider>
          </Suspense>
        </TooltipProvider>
      </body>
    </html>
  );
}
