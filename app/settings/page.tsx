import type { Metadata } from "next";
import { SettingsView } from "@/components/settings-view";

export const metadata: Metadata = {
  title: "Settings | Protees Admin",
  description: "Configure Protees brand details, WhatsApp Business checkout number, shipping rules, and exchange policy.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
