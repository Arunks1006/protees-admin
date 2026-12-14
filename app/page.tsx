import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard | Protees Admin",
  description: "Overview of Protees catalog, category mix, fabric shades, and WhatsApp order desk.",
};

export default function AdminDashboardPage() {
  return <DashboardView />;
}
