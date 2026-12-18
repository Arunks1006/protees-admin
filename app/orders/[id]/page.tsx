import type { Metadata } from "next";
import { OrderDetailsView } from "@/components/order-details-view";

export const metadata: Metadata = {
  title: "Order Details | Protees Admin",
  description: "View full order items, customer shipping details, status timeline, and dispatch tracking.",
};

export default function OrderDetailsPage() {
  return <OrderDetailsView />;
}
