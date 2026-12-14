import type { Metadata } from "next";
import { ProductsManager } from "@/components/products-manager";

export const metadata: Metadata = {
  title: "Products | Protees Admin",
  description: "Create, edit, duplicate, and manage Protees catalog products and fabric shades.",
};

export default function ProductsPage() {
  return <ProductsManager />;
}
