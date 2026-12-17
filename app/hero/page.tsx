import type { Metadata } from "next";
import { HeroManager } from "@/components/hero-manager";

export const metadata: Metadata = {
  title: "Hero section | Protees Admin",
  description: "Manage storefront homepage hero slides, copy, cutouts, and linked products.",
};

export default function HeroPage() {
  return <HeroManager />;
}
