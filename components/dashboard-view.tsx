"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { ProductThumb } from "@/components/product-thumb";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircleIcon,
  ArrowRight02Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle01Icon,
  DeliveryTruck01Icon,
  Package01Icon,
  ShoppingBag02Icon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import { useAdmin } from "@/lib/admin-store";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  renderWhatsAppTemplate,
  rupee,
  type RecentWhatsAppOrder,
} from "@/lib/catalog-seed";

const STATUS_DOT: Record<RecentWhatsAppOrder["status"], string> = {
  Confirmed: "bg-royal-700",
  Dispatched: "bg-emerald-600",
  Delivered: "bg-emerald-700",
  "Pending Chat": "bg-amber-500",
  Cancelled: "bg-ink/35",
  Expired: "bg-red-500",
};

const ORDER_STATUS_ITEMS: Array<{ value: RecentWhatsAppOrder["status"]; label: string }> = [
  { value: "Pending Chat", label: "Pending Chat" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Dispatched", label: "Dispatched" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
  { value: "Expired", label: "Expired" },
];

const ALLOWED_STATUS_TRANSITIONS: Record<
  RecentWhatsAppOrder["status"],
  RecentWhatsAppOrder["status"][]
> = {
  "Pending Chat": ["Confirmed", "Cancelled", "Expired"],
  Confirmed: ["Dispatched", "Delivered", "Cancelled"],
  Dispatched: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: ["Confirmed"],
  Expired: ["Confirmed", "Cancelled"],
};

type OrderFilter = "all" | RecentWhatsAppOrder["status"];

export function DashboardView() {
  const { ready, products, categories, shades, settings, orders, ordersSummary, updateOrderStatus } = useAdmin();
  const [orderFilter, setOrderFilter] = useState<OrderFilter>("all");
  const [orderStatusError, setOrderStatusError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const handleStatusChange = async (order: RecentWhatsAppOrder, nextStatus: RecentWhatsAppOrder["status"]) => {
    if (nextStatus === order.status) return;
    setOrderStatusError("");
    setUpdatingOrderId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus);
    } catch (err) {
      setOrderStatusError(
        err instanceof Error ? err.message : `Could not update status for ${order.id}.`,
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const metrics = useMemo(() => {
    const activeProducts = products.filter((p) => p.active);
    const draftCount = products.length - activeProducts.length;
    const avgPrice = products.length
      ? Math.round(products.reduce((sum, p) => sum + p.price, 0) / products.length)
      : 0;
    const avgDiscount = products.length
      ? Math.round(products.reduce((sum, p) => sum + (1 - p.price / Math.max(1, p.mrp)) * 100, 0) / products.length)
      : 0;
    const totalReviews = products.reduce((sum, p) => sum + p.reviews, 0);
    const avgRating = products.length
      ? (products.reduce((sum, p) => sum + p.rating, 0) / products.length).toFixed(1)
      : "—";

    const confirmedRevenue = ordersSummary.confirmedRevenue;
    const avgOrderValue = ordersSummary.averageConfirmedOrderValue;
    const pendingOrders = orders.filter((o) => o.status === "Pending Chat");
    const confirmedOrders = orders.filter((o) => o.status === "Confirmed");
    const dispatchedOrders = orders.filter((o) => o.status === "Dispatched");
    const deliveredOrders = orders.filter((o) => o.status === "Delivered");
    const cancelledOrders = orders.filter((o) => o.status === "Cancelled");
    const expiredOrders = orders.filter((o) => o.status === "Expired");
    const upiVolume = orders.filter((o) => o.payment === "UPI on WhatsApp").reduce((sum, o) => sum + o.total, 0);
    const codVolume = orders.filter((o) => o.payment === "Cash on Delivery").reduce((sum, o) => sum + o.total, 0);

    const uncoveredShades = shades.filter((shade) => !products.some((p) => p.swatches.some((s) => s.name === shade.name)));
    const emptyCategories = categories.filter((cat) => !products.some((p) => p.category === cat.title));

    const topPerformers = [...products]
      .sort((a, b) => b.reviews * b.rating - a.reviews * a.rating)
      .slice(0, 4);

    return {
      activeCount: activeProducts.length,
      draftCount,
      avgPrice,
      avgDiscount,
      totalReviews,
      avgRating,
      ordersVolume: confirmedRevenue,
      pendingChatVolume: ordersSummary.pendingChatVolume,
      avgOrderValue,
      pendingCount: ordersSummary.countsByStatus["Pending Chat"] ?? pendingOrders.length,
      confirmedCount: ordersSummary.countsByStatus.Confirmed ?? confirmedOrders.length,
      dispatchedCount: ordersSummary.countsByStatus.Dispatched ?? dispatchedOrders.length,
      deliveredCount: ordersSummary.countsByStatus.Delivered ?? deliveredOrders.length,
      cancelledCount: ordersSummary.countsByStatus.Cancelled ?? cancelledOrders.length,
      expiredCount: ordersSummary.countsByStatus.Expired ?? expiredOrders.length,
      upiVolume,
      codVolume,
      uncoveredShades,
      emptyCategories,
      topPerformers,
    };
  }, [products, categories, shades, orders, ordersSummary]);

  const filteredOrders = useMemo(
    () => (orderFilter === "all" ? orders : orders.filter((o) => o.status === orderFilter)),
    [orders, orderFilter],
  );

  const maxCatCount = Math.max(1, ...categories.map((c) => products.filter((p) => p.category === c.title).length));

  const kpis: { label: string; value: string; sub: string; icon: IconSvgElement; badgeDot?: string }[] = [
    {
      label: "Order revenue (recent)",
      value: ready ? rupee(metrics.ordersVolume) : "—",
      sub: `Avg. order ${rupee(metrics.avgOrderValue)} · ${orders.length} WhatsApp orders`,
      icon: WhatsappIcon,
    },
    {
      label: "Pending WhatsApp chats",
      value: ready ? String(metrics.pendingCount) : "—",
      sub: `${metrics.confirmedCount} confirmed · ${metrics.dispatchedCount} dispatched`,
      icon: AlertCircleIcon,
      badgeDot: metrics.pendingCount > 0 ? "bg-amber-500" : "bg-emerald-600",
    },
    {
      label: "Live catalog",
      value: ready ? `${metrics.activeCount} / ${products.length}` : "—",
      sub: `${metrics.draftCount} draft · ${categories.length} categories · ${shades.length} shades`,
      icon: Package01Icon,
    },
    {
      label: "Average selling price",
      value: ready ? rupee(metrics.avgPrice) : "—",
      sub: `Avg. ${metrics.avgDiscount}% off MRP · ${metrics.avgRating}★ (${metrics.totalReviews.toLocaleString("en-IN")})`,
      icon: ShoppingBag02Icon,
    },
  ];

  const orderStatusCounts: Record<OrderFilter, number> = {
    all: orders.length,
    "Pending Chat": metrics.pendingCount,
    Confirmed: metrics.confirmedCount,
    Dispatched: metrics.dispatchedCount,
    Delivered: metrics.deliveredCount,
    Cancelled: metrics.cancelledCount,
    Expired: metrics.expiredCount,
  };

  const buildOrderReplyUrl = (order: RecentWhatsAppOrder) => {
    const template =
      settings.whatsappTemplates?.adminOrderReply || DEFAULT_WHATSAPP_TEMPLATES.adminOrderReply;
    const msg = renderWhatsAppTemplate(
      template,
      {
        customerName: order.customer,
        brandName: settings.brandName || "Protees",
        orderId: order.id,
        itemsSummary: order.itemsSummary,
        total: rupee(order.total),
        status: order.status,
      },
      { preserveTrailingSpace: true },
    );
    return `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(msg)}`;
  };

  const totalVolumeSafe = Math.max(1, metrics.ordersVolume);
  const upiShare = Math.round((metrics.upiVolume / totalVolumeSafe) * 100);
  const codShare = 100 - upiShare;

  return (
    <div className="mx-auto max-w-360 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <p className="text-xs font-medium text-ink/45">Owner overview</p>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-2.5 py-0.5 text-[11px] font-medium text-ink/70">
              <span className={`size-1.5 rounded-full ${metrics.pendingCount > 0 ? "bg-amber-500" : "bg-emerald-600"}`} />
              {metrics.pendingCount > 0
                ? `${metrics.pendingCount} ${metrics.pendingCount === 1 ? "order needs reply" : "orders need reply"}`
                : "All chats replied"}
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{settings.brandName}</h1>
          <p className="mt-1 text-sm text-ink/55">
            Live fulfillment queue, catalog coverage, and store rules for {settings.location}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/products"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85"
          >
            Manage products <HugeiconsIcon icon={ArrowRight02Icon} size={14} strokeWidth={1.6} />
          </Link>
          <Link
            href="/products/categories"
            className="inline-flex h-10 items-center rounded-lg border border-ink/12 bg-white px-4 text-xs font-medium text-ink/75 transition hover:border-ink/30 hover:text-ink"
          >
            Categories
          </Link>
          <Link
            href="/settings"
            className="inline-flex h-10 items-center rounded-lg border border-ink/12 bg-white px-4 text-xs font-medium text-ink/75 transition hover:border-ink/30 hover:text-ink"
          >
            Settings
          </Link>
        </div>
      </div>

      {/* KPI cards */}
      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-xl border border-ink/8 bg-white p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {k.badgeDot && <span className={`size-2 rounded-full ${k.badgeDot}`} />}
                <p className="text-xs font-medium text-ink/50">{k.label}</p>
              </div>
              <span className="flex size-8 items-center justify-center rounded-lg bg-paper text-ink/60">
                <HugeiconsIcon icon={k.icon} size={16} strokeWidth={1.6} />
              </span>
            </div>
            <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-ink sm:text-3xl">{k.value}</p>
            <p className="mt-1 text-xs text-ink/45">{k.sub}</p>
          </div>
        ))}
      </section>

      {/* Primary owner workspace: Fulfillment Queue + Action Insights */}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.6fr]">
        {/* WhatsApp Order Queue */}
        <section className="min-w-0 rounded-xl border border-ink/8 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/8 pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">WhatsApp fulfillment queue</h2>
              <p className="mt-0.5 text-xs text-ink/50">Track customer chats, payment mode, and dispatch status</p>
            </div>
            <a
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-ink/12 bg-[#fafafa] px-3 py-1.5 text-xs font-medium text-ink/75 transition hover:border-ink/30 hover:text-ink"
            >
              <HugeiconsIcon icon={WhatsappIcon} size={14} strokeWidth={1.6} />
              +{settings.whatsappNumber}
            </a>
          </div>

          {/* Order status filter tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {(["all", "Pending Chat", "Confirmed", "Dispatched", "Delivered", "Expired"] as const).map((tab) => {
              const active = orderFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setOrderFilter(tab)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-ink/10 bg-[#fafafa] text-ink/65 hover:border-ink/30 hover:text-ink"
                  }`}
                >
                  {tab !== "all" && <span className={`size-1.5 rounded-full ${STATUS_DOT[tab]}`} />}
                  <span>{tab === "all" ? "All" : tab}</span>
                  <span className={active ? "text-white/70" : "text-ink/40"}>({orderStatusCounts[tab]})</span>
                </button>
              );
            })}
          </div>

          {orderStatusError && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
            >
              <span>{orderStatusError}</span>
              <button
                type="button"
                onClick={() => setOrderStatusError("")}
                className="text-red-500 hover:text-red-700"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="mt-4 overflow-x-auto">
            {filteredOrders.length === 0 ? (
              <p className="py-10 text-center text-xs text-ink/50">No orders in this status.</p>
            ) : (
              <table className="w-full min-w-160 text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/8 text-xs font-medium text-ink/45">
                    <th className="py-3 pr-4 font-medium">Order</th>
                    <th className="py-3 pr-4 font-medium">Customer</th>
                    <th className="py-3 pr-4 font-medium">Items &amp; payment</th>
                    <th className="py-3 pr-4 font-medium">Total</th>
                    <th className="py-3 pr-3 font-medium">Status</th>
                    <th className="py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/6">
                  {filteredOrders.map((order) => (
                    <tr key={order.id} className="align-top transition hover:bg-[#fafafa]/70">
                      <td className="py-3.5 pr-4">
                        <p className="text-xs font-semibold text-ink">{order.id}</p>
                        <p className="mt-0.5 text-[11px] text-ink/45">{order.date}</p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="text-xs font-medium text-ink">{order.customer}</p>
                        <p className="mt-0.5 text-[11px] text-ink/45">{order.city}</p>
                      </td>
                      <td className="max-w-xs py-3.5 pr-4">
                        <p className="text-xs leading-relaxed text-ink/75">{order.itemsSummary}</p>
                        <span className="mt-1 inline-block rounded bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink/60">
                          {order.payment}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-semibold tabular-nums text-ink">{rupee(order.total)}</td>
                      <td className="py-3.5 pr-3">
                        <Select
                          items={ORDER_STATUS_ITEMS}
                          value={order.status}
                          disabled={updatingOrderId === order.id}
                          onValueChange={(value) => {
                            if (value) void handleStatusChange(order, value as RecentWhatsAppOrder["status"]);
                          }}
                        >
                          <SelectTrigger
                            size="sm"
                            aria-label={`Status for ${order.id}`}
                            className="h-8 gap-2 rounded-md border-ink/12 px-2.5 text-xs font-medium"
                          >
                            <span className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[order.status]}`} />
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {ORDER_STATUS_ITEMS.map((item) => {
                                const allowedNext = ALLOWED_STATUS_TRANSITIONS[order.status] ?? [];
                                const selectable =
                                  item.value === order.status || allowedNext.includes(item.value);
                                return (
                                  <SelectItem key={item.value} value={item.value} disabled={!selectable}>
                                    <span className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[item.value]}`} />
                                    {item.label}
                                  </SelectItem>
                                );
                              })}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-3.5 text-right">
                        <a
                          href={buildOrderReplyUrl(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1 rounded-md border border-ink/12 bg-white px-2.5 text-[11px] font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink"
                        >
                          Reply <HugeiconsIcon icon={ArrowUpRight01Icon} size={12} strokeWidth={1.6} />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </section>

        {/* Right Owner Column: Payment Split + Catalog Checklist + Rules */}
        <aside className="space-y-6">
          {/* Payment & Fulfillment Breakdown */}
          <div className="rounded-xl border border-ink/8 bg-white p-6">
            <h2 className="text-base font-semibold text-ink">Payment &amp; dispatch mix</h2>
            <p className="mt-0.5 text-xs text-ink/50">Prepaid UPI vs Cash on Delivery</p>

            <div className="mt-4 space-y-3">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink">UPI on WhatsApp</span>
                  <span className="font-semibold tabular-nums text-ink">
                    {rupee(metrics.upiVolume)} ({upiShare}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
                  <div className="h-full rounded-full bg-ink transition-[width]" style={{ width: `${upiShare}%` }} />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink">Cash on Delivery</span>
                  <span className="font-semibold tabular-nums text-ink">
                    {rupee(metrics.codVolume)} ({codShare}%)
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper">
                  <div className="h-full rounded-full bg-ink/40 transition-[width]" style={{ width: `${codShare}%` }} />
                </div>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 border-t border-ink/8 pt-4 text-center">
              {(["Pending Chat", "Confirmed", "Dispatched"] as const).map((st) => (
                <div key={st} className="rounded-lg bg-[#fafafa] px-2 py-2">
                  <p className="text-sm font-semibold tabular-nums text-ink">{orderStatusCounts[st]}</p>
                  <p className="mt-0.5 flex items-center justify-center gap-1 text-[10px] text-ink/50">
                    <span className={`size-1.5 rounded-full ${STATUS_DOT[st]}`} />
                    {st === "Pending Chat" ? "Pending" : st}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Owner Attention / Catalog Health */}
          <div className="rounded-xl border border-ink/8 bg-white p-6">
            <h2 className="text-base font-semibold text-ink">Catalog readiness</h2>
            <p className="mt-0.5 text-xs text-ink/50">Items to review before sharing links</p>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li className="flex items-center justify-between gap-3 rounded-lg border border-ink/8 bg-[#fafafa] px-3 py-2.5">
                <span className="flex items-center gap-2 text-ink/75">
                  <HugeiconsIcon
                    icon={metrics.draftCount > 0 ? AlertCircleIcon : CheckmarkCircle01Icon}
                    size={15}
                    strokeWidth={1.7}
                    className={metrics.draftCount > 0 ? "text-amber-600" : "text-emerald-600"}
                  />
                  Draft (hidden) products
                </span>
                <Link href="/products" className="font-semibold tabular-nums text-ink underline-offset-4 hover:underline">
                  {metrics.draftCount}
                </Link>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-lg border border-ink/8 bg-[#fafafa] px-3 py-2.5">
                <span className="flex items-center gap-2 text-ink/75">
                  <HugeiconsIcon
                    icon={metrics.emptyCategories.length > 0 ? AlertCircleIcon : CheckmarkCircle01Icon}
                    size={15}
                    strokeWidth={1.7}
                    className={metrics.emptyCategories.length > 0 ? "text-amber-600" : "text-emerald-600"}
                  />
                  Empty categories
                </span>
                <Link href="/products/categories" className="font-semibold tabular-nums text-ink underline-offset-4 hover:underline">
                  {metrics.emptyCategories.length}
                </Link>
              </li>
              <li className="flex items-center justify-between gap-3 rounded-lg border border-ink/8 bg-[#fafafa] px-3 py-2.5">
                <span className="flex items-center gap-2 text-ink/75">
                  <HugeiconsIcon
                    icon={metrics.uncoveredShades.length > 0 ? AlertCircleIcon : CheckmarkCircle01Icon}
                    size={15}
                    strokeWidth={1.7}
                    className={metrics.uncoveredShades.length > 0 ? "text-amber-600" : "text-emerald-600"}
                  />
                  Unused fabric shades
                </span>
                <Link href="/settings" className="font-semibold tabular-nums text-ink underline-offset-4 hover:underline">
                  {metrics.uncoveredShades.length}
                </Link>
              </li>
            </ul>
          </div>
        </aside>
      </div>

      {/* Bottom Intelligence Row: Categories + Top Styles + Fabric Shades + Store Rules */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Category Performance & Pricing */}
        <section className="rounded-xl border border-ink/8 bg-white p-6">
          <div className="flex items-center justify-between gap-4 border-b border-ink/8 pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Category performance</h2>
              <p className="mt-0.5 text-xs text-ink/50">Styles, average price, and share</p>
            </div>
            <Link href="/products/categories" className="flex items-center gap-1 text-xs font-medium text-ink/65 hover:text-ink">
              Manage <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={1.6} />
            </Link>
          </div>

          <ul className="mt-5 space-y-5">
            {categories.map((cat, idx) => {
              const items = products.filter((p) => p.category === cat.title);
              const pct = Math.round((items.length / maxCatCount) * 100);
              const catAvg = items.length ? Math.round(items.reduce((s, p) => s + p.price, 0) / items.length) : 0;
              return (
                <li key={cat.handle}>
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        <span className="mr-2 text-xs text-ink/35">{String(idx + 1).padStart(2, "0")}</span>
                        {cat.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink/45">
                        {items.length ? `Avg. ${rupee(catAvg)}` : "No styles yet"} · {cat.note}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-ink/75">
                      {items.length} {items.length === 1 ? "style" : "styles"}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper">
                    <div className="h-full rounded-full bg-ink/80 transition-[width] duration-500" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Top Performing Styles */}
        <section className="rounded-xl border border-ink/8 bg-white p-6">
          <div className="flex items-center justify-between border-b border-ink/8 pb-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Top performing styles</h2>
              <p className="mt-0.5 text-xs text-ink/50">Ranked by customer reviews &amp; rating</p>
            </div>
            <Link href="/products" className="text-xs font-medium text-ink/65 hover:text-ink">
              View all
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-ink/6">
            {metrics.topPerformers.map((p) => (
              <li key={p.slug} className="flex items-center gap-3 py-3">
                <div className="relative aspect-3/4 w-10 shrink-0 overflow-hidden rounded-md bg-paper">
                  <ProductThumb src={p.image} alt={p.name} sizes="40px" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-ink">{p.name}</p>
                  <p className="mt-0.5 truncate text-[11px] text-ink/45">
                    {p.rating}★ ({p.reviews}) · {p.fit}
                  </p>
                </div>
                <p className="shrink-0 text-xs font-semibold tabular-nums text-ink">{rupee(p.price)}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Fabric Shade Coverage + Active Storefront Rules */}
        <div className="space-y-6">
          <section className="rounded-xl border border-ink/8 bg-white p-6">
            <div className="flex items-center justify-between gap-4 border-b border-ink/8 pb-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Fabric shade demand</h2>
                <p className="mt-0.5 text-xs text-ink/50">Coverage across {shades.length} palette colors</p>
              </div>
              <Link href="/settings" className="text-xs font-medium text-ink/65 hover:text-ink">
                Edit palette
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {shades.map((shade) => {
                const count = products.filter((p) => p.swatches.some((s) => s.name === shade.name)).length;
                return (
                  <div key={shade.name} className="flex items-center gap-2.5 rounded-lg border border-ink/8 bg-[#fafafa] px-2.5 py-2">
                    <span
                      className="size-3.5 shrink-0 rounded-full ring-1 ring-ink/15"
                      style={{ background: shade.hex }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-ink">{shade.name}</p>
                      <p className="text-[11px] text-ink/45">
                        {count} {count === 1 ? "style" : "styles"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-ink/8 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-ink/70">
                <HugeiconsIcon icon={DeliveryTruck01Icon} size={17} strokeWidth={1.6} />
                <h2 className="text-sm font-semibold text-ink">Storefront rules</h2>
              </div>
              <Link href="/settings" className="text-xs font-medium text-ink/60 hover:text-ink">
                Edit
              </Link>
            </div>
            <ul className="mt-4 space-y-2 text-xs text-ink/60">
              <li className="flex justify-between gap-3">
                <span>Free shipping threshold</span>
                <strong className="font-semibold text-ink">{rupee(settings.freeShippingAt)}</strong>
              </li>
              <li className="flex justify-between gap-3">
                <span>Standard shipping fee</span>
                <strong className="font-semibold text-ink">{rupee(settings.shippingFee)}</strong>
              </li>
              <li className="flex justify-between gap-3">
                <span>Exchange window</span>
                <strong className="font-semibold text-ink">{settings.exchangeWindowDays} days</strong>
              </li>
              <li className="flex justify-between gap-3">
                <span>WhatsApp payments</span>
                <strong className="font-semibold text-ink">
                  {settings.codEnabled ? "COD" : "—"} / {settings.upiOnWhatsAppEnabled ? "UPI" : "—"}
                </strong>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
