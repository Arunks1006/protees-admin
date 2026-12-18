"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Cancel01Icon,
  DashboardCircleIcon,
  Image01Icon,
  Logout01Icon,
  Menu02Icon,
  Package01Icon,
  Settings01Icon,
  ShoppingBag02Icon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import { ActionTooltip } from "@/components/ui/tooltip";
import { useAdmin } from "@/lib/admin-store";
import { Wordmark } from "./wordmark";

type SubNavItem = {
  href: string;
  label: string;
};

const PRODUCT_SUBNAV: SubNavItem[] = [
  { href: "/products", label: "Products" },
  { href: "/products/categories", label: "Categories" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { products, settings, orders } = useAdmin();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [productOpen, setProductOpen] = useState(true);
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const isLogin = pathname.startsWith("/login");
  const isOrders = pathname.startsWith("/orders");
  const isProductSection = pathname.startsWith("/products");
  const isHeroSection = pathname.startsWith("/hero");
  const isDashboard = pathname === "/";
  const isSettings = pathname.startsWith("/settings");

  const enquiryCount = orders.filter((o) => o.status === "Enquiry").length;

  useEffect(() => {
    if (!confirmSignOutOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !signingOut) setConfirmSignOutOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmSignOutOpen, signingOut]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setConfirmSignOutOpen(false);
    } finally {
      setSigningOut(false);
      router.replace("/login");
      router.refresh();
    }
  };

  const breadcrumb = (() => {
    if (pathname === "/products/categories") return ["Product", "Categories"];
    if (pathname.startsWith("/products")) return ["Product", "Products"];
    if (pathname.startsWith("/orders/")) {
      const detailId = pathname.slice("/orders/".length);
      return ["Orders", decodeURIComponent(detailId)];
    }
    if (isOrders) return ["Orders"];
    if (isHeroSection) return ["Hero section"];
    if (isSettings) return ["Settings"];
    return ["Dashboard"];
  })();

  useEffect(() => {
    if (!mobileOpen) return;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) =>
      e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const sidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-ink/8 px-5">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-2 text-ink"
          aria-label="Protees Admin home"
        >
          <Image
            src="/logo.svg"
            alt=""
            width={26}
            height={30}
            priority
            className="h-7 w-auto"
          />
          <Wordmark className="h-5 w-auto" />
        </Link>
        <span className="rounded-md border border-ink/12 bg-paper px-2 py-0.5 text-[10px] font-medium text-ink/60">
          Admin
        </span>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <p className="px-3 text-[11px] font-medium text-ink/40">Menu</p>
        <nav aria-label="Admin sidebar" className="mt-2 space-y-1">
          <Link
            href="/"
            onClick={onNavigate}
            aria-current={isDashboard ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
              isDashboard
                ? "bg-paper font-semibold text-ink"
                : "font-medium text-ink/60 hover:bg-paper/60 hover:text-ink"
            }`}
          >
            <HugeiconsIcon
              icon={DashboardCircleIcon}
              size={18}
              strokeWidth={1.6}
              className={
                isDashboard ? "text-ink" : "text-ink/45 group-hover:text-ink/75"
              }
            />
            <span className="flex-1 whitespace-nowrap">Dashboard</span>
          </Link>

          <Link
            href="/orders"
            onClick={onNavigate}
            aria-current={isOrders ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
              isOrders
                ? "bg-paper font-semibold text-ink"
                : "font-medium text-ink/60 hover:bg-paper/60 hover:text-ink"
            }`}
          >
            <HugeiconsIcon
              icon={ShoppingBag02Icon}
              size={18}
              strokeWidth={1.6}
              className={
                isOrders ? "text-ink" : "text-ink/45 group-hover:text-ink/75"
              }
            />
            <span className="flex-1 whitespace-nowrap">Orders</span>
            {enquiryCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-amber-800">
                {enquiryCount}
              </span>
            )}
          </Link>

          <div>
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => setProductOpen((v) => !v)}
              aria-expanded={productOpen}
              className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                isProductSection
                  ? "font-semibold text-ink"
                  : "font-medium text-ink/60 hover:bg-paper/60 hover:text-ink"
              }`}
            >
              <HugeiconsIcon
                icon={Package01Icon}
                size={18}
                strokeWidth={1.6}
                className={
                  isProductSection
                    ? "text-ink"
                    : "text-ink/45 group-hover:text-ink/75"
                }
              />
              <span className="flex-1 whitespace-nowrap">Product</span>
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                size={15}
                strokeWidth={1.8}
                className={`text-ink/40 transition-transform duration-200 ${productOpen ? "rotate-180" : ""}`}
              />
            </button>

            {productOpen && (
              <div className="mt-1 ml-5 space-y-1 border-l border-ink/10 pl-3">
                {PRODUCT_SUBNAV.map((sub) => {
                  const active =
                    sub.href === "/products"
                      ? pathname === "/products"
                      : pathname.startsWith(sub.href);
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`block rounded-lg px-3 py-2 text-xs transition ${
                        active
                          ? "bg-paper font-semibold text-ink"
                          : "font-medium text-ink/60 hover:bg-paper/60 hover:text-ink"
                      }`}
                    >
                      {sub.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            href="/hero"
            onClick={onNavigate}
            aria-current={isHeroSection ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
              isHeroSection
                ? "bg-paper font-semibold text-ink"
                : "font-medium text-ink/60 hover:bg-paper/60 hover:text-ink"
            }`}
          >
            <HugeiconsIcon
              icon={Image01Icon}
              size={18}
              strokeWidth={1.6}
              className={
                isHeroSection ? "text-ink" : "text-ink/45 group-hover:text-ink/75"
              }
            />
            <span className="flex-1 whitespace-nowrap">Hero section</span>
          </Link>

          <Link
            href="/settings"
            onClick={onNavigate}
            aria-current={isSettings ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
              isSettings
                ? "bg-paper font-semibold text-ink"
                : "font-medium text-ink/60 hover:bg-paper/60 hover:text-ink"
            }`}
          >
            <HugeiconsIcon
              icon={Settings01Icon}
              size={18}
              strokeWidth={1.6}
              className={
                isSettings ? "text-ink" : "text-ink/45 group-hover:text-ink/75"
              }
            />
            <span className="flex-1 whitespace-nowrap">Settings</span>
          </Link>
        </nav>

        {/* Subtle WhatsApp desk summary */}
        <div className="mt-8 rounded-lg border border-ink/8 bg-paper/50 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-ink/50">
              WhatsApp desk
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink/70">
              <span className="size-1.5 rounded-full bg-emerald-600" /> Active
            </span>
          </div>
          <p className="mt-2 text-xs font-semibold tabular-nums text-ink">
            +{settings.whatsappNumber}
          </p>
          <p className="mt-1 text-xs text-ink/50">
            {enquiryCount} enquiries ·{" "}
            {products.filter((p) => p.active).length} active styles
          </p>
          <Link
            href="/settings"
            onClick={onNavigate}
            className="mt-3 inline-block text-xs font-medium text-ink/70 underline underline-offset-4 hover:text-ink"
          >
            Configure
          </Link>
        </div>
      </div>

      {/* Footer identity */}
      <div className="border-t border-ink/8 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink text-[11px] font-semibold text-white">
            PR
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-ink">
              {settings.brandName}
            </p>
            <p className="truncate text-[11px] text-ink/45">
              {settings.location}
            </p>
          </div>
          <ActionTooltip label="Sign out">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() => {
                setMobileOpen(false);
                setConfirmSignOutOpen(true);
              }}
              disabled={signingOut}
              aria-label="Sign out"
              className="flex size-8 shrink-0 items-center justify-center rounded-md border border-ink/12 text-ink/55 transition hover:border-ink/35 hover:text-ink disabled:opacity-50"
            >
              <HugeiconsIcon icon={Logout01Icon} size={15} strokeWidth={1.7} />
            </button>
          </ActionTooltip>
        </div>
      </div>
    </div>
  );

  if (isLogin) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#fafafa] text-ink lg:grid lg:grid-cols-[17rem_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden border-r border-ink/8 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent()}
      </aside>

      {/* Mobile slide-over sidebar */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${mobileOpen ? "" : "pointer-events-none"}`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={() => setMobileOpen(false)}
          className={`absolute inset-0 bg-ink/30 backdrop-blur-xs transition-opacity duration-300 ${mobileOpen ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
          inert={!mobileOpen}
          className={`relative h-full w-72 max-w-[85vw] border-r border-ink/10 bg-white shadow-xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            type="button"
            suppressHydrationWarning
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
            className="absolute right-3 top-3 z-10 flex size-10 items-center justify-center text-ink/60 hover:text-ink"
          >
            <HugeiconsIcon icon={Cancel01Icon} size={19} strokeWidth={1.6} />
          </button>
          {sidebarContent(() => setMobileOpen(false))}
        </aside>
      </div>

      {/* Main area */}
      <div className="flex min-w-0 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-ink/8 bg-white/95 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-8 lg:px-10">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="-ml-2 flex size-9 shrink-0 items-center justify-center rounded-md text-ink/70 hover:bg-paper hover:text-ink lg:hidden"
              >
                <HugeiconsIcon icon={Menu02Icon} size={20} strokeWidth={1.6} />
              </button>
              <div className="flex items-center gap-2 text-xs text-ink/45">
                <span className="hidden sm:inline">Console</span>
                {breadcrumb.map((part, i) => (
                  <span key={part} className="flex items-center gap-2">
                    <span className={i === 0 ? "hidden sm:inline" : ""}>/</span>
                    <span
                      className={
                        i === breadcrumb.length - 1
                          ? "truncate text-sm font-semibold text-ink"
                          : "hidden text-xs text-ink/55 sm:inline"
                      }
                    >
                      {part}
                    </span>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <a
                href={`https://wa.me/${settings.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-9 items-center gap-2 rounded-lg border border-ink/12 bg-white px-3.5 text-xs font-medium text-ink/75 transition hover:border-ink/30 hover:text-ink sm:inline-flex"
              >
                <HugeiconsIcon
                  icon={WhatsappIcon}
                  size={15}
                  strokeWidth={1.6}
                  className="text-ink/60"
                />
                Order desk
              </a>
              <Link
                href="/products"
                className="inline-flex h-9 items-center rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85"
              >
                Catalog ({products.length})
              </Link>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 px-4 py-7 sm:px-8 sm:py-8 lg:px-10">
          {children}
        </main>
      </div>

      {confirmSignOutOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => {
              if (!signingOut) setConfirmSignOutOpen(false);
            }}
            className="absolute inset-0 bg-ink/30 backdrop-blur-xs"
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-signout-title"
            className="relative z-10 w-full max-w-sm rounded-xl border border-ink/10 bg-white p-6 shadow-2xl"
          >
            <p className="text-xs font-medium text-ink/45">Session</p>
            <h2 id="admin-signout-title" className="mt-1 text-lg font-semibold text-ink">
              Sign out of Protees Admin?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-ink/55">
              You will need to enter your owner credentials again to manage products, hero slides, and settings.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={signingOut}
                onClick={() => setConfirmSignOutOpen(false)}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-ink/15 px-4 text-xs font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void handleSignOut()}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-60"
              >
                <HugeiconsIcon icon={Logout01Icon} size={14} strokeWidth={1.7} />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
