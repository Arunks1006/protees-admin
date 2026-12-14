import type { Metadata } from "next";
import { CategoriesManager } from "@/components/categories-manager";

export const metadata: Metadata = {
  title: "Categories | Protees Admin",
  description: "Create, edit, and organize Protees cloth categories.",
};

export default function CategoriesPage() {
  return <CategoriesManager />;
}
