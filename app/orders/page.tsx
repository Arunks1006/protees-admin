import type { Metadata } from "next";
import { OrdersManager } from "@/components/orders-manager";

export const metadata: Metadata = {
  title: "Orders | Protees Admin",
  description: "Track WhatsApp checkout orders, customer addresses, fulfillment status, and courier tracking.",
};

export default function OrdersPage() {
  return <OrdersManager />;
}
