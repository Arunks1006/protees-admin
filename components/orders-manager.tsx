"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  ArrowUpRight01Icon,
  Search01Icon,
  WhatsappIcon,
} from "@hugeicons/core-free-icons";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActionTooltip } from "@/components/ui/tooltip";
import { useAdmin } from "@/lib/admin-store";
import { rupee, type RecentWhatsAppOrder } from "@/lib/catalog-seed";
import {
  ALLOWED_STATUS_TRANSITIONS,
  ORDER_STATUS_ITEMS,
  STATUS_DOT,
  buildOrderReplyUrl,
} from "@/lib/order-helpers";

type OrderFilter = "all" | RecentWhatsAppOrder["status"];

function formatShortDate(iso?: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const ORDERS_PER_PAGE = 10;

export function OrdersManager() {
  const { ready, orders, ordersSummary, settings, updateOrderStatus } = useAdmin();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderFilter>("all");
  const [page, setPage] = useState(1);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState("");

  const statusCounts = useMemo<Record<OrderFilter, number>>(
    () => ({
      all: orders.length,
      Enquiry:
        ordersSummary.countsByStatus.Enquiry ??
        orders.filter((o) => o.status === "Enquiry").length,
      Confirmed:
        ordersSummary.countsByStatus.Confirmed ??
        orders.filter((o) => o.status === "Confirmed").length,
      Delivered:
        ordersSummary.countsByStatus.Delivered ??
        orders.filter((o) => o.status === "Delivered").length,
      Cancelled:
        ordersSummary.countsByStatus.Cancelled ??
        orders.filter((o) => o.status === "Cancelled").length,
    }),
    [orders, ordersSummary],
  );

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== "all" && order.status !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        order.id,
        order.customer,
        order.phone,
        order.email,
        order.city,
        order.addressSummary,
        order.itemsSummary,
        order.payment,
        order.tracking?.courier,
        order.tracking?.trackingNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [orders, statusFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * ORDERS_PER_PAGE;
  const paginatedOrders = useMemo(
    () => filteredOrders.slice(startIndex, startIndex + ORDERS_PER_PAGE),
    [filteredOrders, startIndex],
  );

  const handleStatusChange = async (
    order: RecentWhatsAppOrder,
    nextStatus: RecentWhatsAppOrder["status"],
  ) => {
    if (nextStatus === order.status) return;
    setStatusError("");
    setUpdatingOrderId(order.id);
    try {
      await updateOrderStatus(order.id, nextStatus);
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : `Could not update status for ${order.id}.`,
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const kpis = [
    {
      label: "Total orders",
      value: ready ? String(ordersSummary.totalOrders || orders.length) : "—",
      sub: `${statusCounts.Delivered} delivered · ${statusCounts.Cancelled} cancelled`,
    },
    {
      label: "Confirmed sales",
      value: ready ? rupee(ordersSummary.confirmedRevenue) : "—",
      sub: `${statusCounts.Confirmed + statusCounts.Delivered} confirmed & delivered`,
    },
    {
      label: "WhatsApp enquiries",
      value: ready ? String(statusCounts.Enquiry) : "—",
      sub: `${rupee(ordersSummary.pendingChatVolume)} awaiting confirmation`,
    },
    {
      label: "Average order value",
      value: ready ? rupee(ordersSummary.averageConfirmedOrderValue) : "—",
      sub: `Orders above ${rupee(settings.freeShippingAt)} ship free`,
    },
  ];

  return (
    <div className="mx-auto max-w-360 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <p className="text-xs font-medium text-ink/45">Fulfillment</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Orders
          </h1>
          <p className="mt-1 text-sm text-ink/55">
            Track every WhatsApp order, delivery address, payment mode, dispatch tracking, and customer chat.
          </p>
        </div>

        <a
          href={`https://wa.me/${settings.whatsappNumber}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-ink/15 bg-white px-4 text-xs font-medium text-ink transition hover:border-ink"
        >
          <HugeiconsIcon icon={WhatsappIcon} size={15} strokeWidth={1.7} />
          Desk: +{settings.whatsappNumber}
        </a>
      </div>

      {/* KPI Strip */}
      <section aria-label="Order metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <div key={item.label} className="rounded-xl border border-ink/8 bg-white p-5">
            <p className="text-xs font-medium text-ink/50">{item.label}</p>
            <p className="mt-2.5 text-2xl font-semibold tracking-tight tabular-nums text-ink">
              {item.value}
            </p>
            <p className="mt-1 text-xs text-ink/45">{item.sub}</p>
          </div>
        ))}
      </section>

      {/* Filter & Search Bar */}
      <div className="space-y-3 rounded-xl border border-ink/8 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1">
            <HugeiconsIcon
              icon={Search01Icon}
              size={16}
              strokeWidth={1.6}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink/45"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search by order ID, customer name, phone, city, tracking, or product…"
              aria-label="Search orders"
              className="h-9 w-full rounded-lg border border-ink/12 bg-[#fafafa] pl-9 pr-4 text-sm text-ink outline-none focus:border-ink [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
          <p className="shrink-0 text-xs font-medium tabular-nums text-ink/50">
            Showing {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["all", "Enquiry", "Confirmed", "Delivered", "Cancelled"] as const).map(
            (tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-ink/10 bg-[#fafafa] text-ink/65 hover:border-ink/30 hover:text-ink"
                  }`}
                >
                  {tab !== "all" && <span className={`size-1.5 rounded-full ${STATUS_DOT[tab]}`} />}
                  <span>{tab === "all" ? "All" : tab}</span>
                  <span className={active ? "text-white/70" : "text-ink/40"}>
                    ({statusCounts[tab]})
                  </span>
                </button>
              );
            },
          )}
        </div>
      </div>

      {statusError && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
        >
          <span>{statusError}</span>
          <button
            type="button"
            onClick={() => setStatusError("")}
            className="text-red-500 hover:text-red-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {!ready ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" aria-label="Loading orders" />
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-ink/8 bg-white px-6 py-16 text-center">
          <p className="text-lg font-semibold text-ink">No matching orders</p>
          <p className="mt-1 text-sm text-ink/50">
            Try clearing your search or status filter to inspect all orders.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Orders Table */}
          <div className="hidden overflow-hidden rounded-xl border border-ink/8 bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-225 border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink/8 bg-[#fafafa] text-xs font-medium text-ink/50">
                    <th className="px-5 py-3.5 font-medium">Order</th>
                    <th className="px-4 py-3.5 font-medium">Customer &amp; address</th>
                    <th className="px-4 py-3.5 font-medium">Items &amp; payment</th>
                    <th className="px-4 py-3.5 font-medium">Amount</th>
                    <th className="px-4 py-3.5 font-medium">Status &amp; dispatch</th>
                    <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/6">
                  {paginatedOrders.map((order) => {
                    const replyUrl = buildOrderReplyUrl(order, settings);
                    return (
                      <tr key={order.id} className="align-top transition hover:bg-[#fafafa]/80">
                        <td className="px-5 py-4">
                          <p className="text-xs font-semibold text-ink">{order.id}</p>
                          <p className="mt-0.5 text-[11px] text-ink/45">{order.date}</p>
                          {order.status === "Enquiry" && order.expiresAt && (
                            <p className="mt-1 text-[10px] font-medium text-amber-700">
                              Expires {formatShortDate(order.expiresAt)}
                            </p>
                          )}
                        </td>

                        <td className="max-w-60 px-4 py-4">
                          <p className="text-xs font-semibold text-ink">{order.customer}</p>
                          <p className="mt-0.5 text-[11px] font-medium text-ink/65">
                            {order.phone || "No phone"}
                            {order.email ? ` · ${order.email}` : ""}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink/45">
                            {order.addressSummary || order.city}
                          </p>
                        </td>

                        <td className="max-w-xs px-4 py-4">
                          <p className="text-xs leading-relaxed text-ink/80">{order.itemsSummary}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink/65">
                              {order.payment}
                            </span>
                            {order.tracking?.trackingNumber && (
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-700">
                                {order.tracking.courier ? `${order.tracking.courier}: ` : ""}
                                {order.tracking.trackingNumber}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4 whitespace-nowrap">
                          <p className="text-xs font-semibold tabular-nums text-ink">
                            {rupee(order.total)}
                          </p>
                          {order.subtotal !== undefined && (
                            <p className="mt-0.5 text-[10px] tabular-nums text-ink/45">
                              Sub {rupee(order.subtotal)} · Ship{" "}
                              {order.shipping ? rupee(order.shipping) : "Free"}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <Select
                            items={ORDER_STATUS_ITEMS}
                            value={order.status}
                            disabled={updatingOrderId === order.id}
                            onValueChange={(value) => {
                              if (value) {
                                void handleStatusChange(
                                  order,
                                  value as RecentWhatsAppOrder["status"],
                                );
                              }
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

                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/orders/${encodeURIComponent(order.id)}`}
                              className="inline-flex h-8 items-center rounded-md border border-ink/12 bg-white px-2.5 text-[11px] font-medium text-ink/70 transition hover:border-ink/35 hover:text-ink"
                            >
                              Details
                            </Link>
                            {replyUrl ? (
                              <a
                                href={replyUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`WhatsApp ${order.customer} (${order.phone})`}
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-ink/12 bg-white px-2.5 text-[11px] font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink"
                              >
                                Reply <HugeiconsIcon icon={ArrowUpRight01Icon} size={12} strokeWidth={1.6} />
                              </a>
                            ) : (
                              <span className="inline-flex h-8 cursor-not-allowed items-center rounded-md border border-ink/8 bg-[#fafafa] px-2.5 text-[11px] text-ink/35">
                                No phone
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <ul className="space-y-3 md:hidden">
            {paginatedOrders.map((order) => {
              const replyUrl = buildOrderReplyUrl(order, settings);
              return (
                <li key={order.id} className="rounded-xl border border-ink/8 bg-white p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-ink">{order.id}</p>
                      <p className="text-[11px] text-ink/45">{order.date}</p>
                    </div>
                    <p className="text-sm font-semibold tabular-nums text-ink">{rupee(order.total)}</p>
                  </div>

                  <div className="text-xs">
                    <p className="font-medium text-ink">
                      {order.customer} {order.phone ? `· ${order.phone}` : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink/50">
                      {order.addressSummary || order.city}
                    </p>
                  </div>

                  <p className="text-xs leading-relaxed text-ink/75">{order.itemsSummary}</p>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Select
                      items={ORDER_STATUS_ITEMS}
                      value={order.status}
                      disabled={updatingOrderId === order.id}
                      onValueChange={(value) => {
                        if (value) {
                          void handleStatusChange(order, value as RecentWhatsAppOrder["status"]);
                        }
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

                    <Link
                      href={`/orders/${encodeURIComponent(order.id)}`}
                      className="inline-flex h-8 items-center rounded-md border border-ink/12 bg-white px-2.5 text-xs font-medium text-ink/70"
                    >
                      Details
                    </Link>

                    {replyUrl && (
                      <a
                        href={replyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto inline-flex h-8 items-center gap-1 rounded-md border border-ink/12 bg-white px-2.5 text-xs font-medium text-ink"
                      >
                        Reply <HugeiconsIcon icon={ArrowUpRight01Icon} size={12} strokeWidth={1.6} />
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Pagination bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ink/8 bg-white px-5 py-3.5">
            <p className="text-xs tabular-nums text-ink/55">
              Showing {startIndex + 1}–{Math.min(startIndex + ORDERS_PER_PAGE, filteredOrders.length)} of{" "}
              {filteredOrders.length} {filteredOrders.length === 1 ? "order" : "orders"}
              <span className="mx-1.5 text-ink/25">·</span>
              Page {safePage} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <ActionTooltip label="Previous page">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                  className="flex size-8 items-center justify-center rounded-lg border border-ink/15 bg-white text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <HugeiconsIcon icon={ArrowLeft02Icon} size={15} strokeWidth={1.7} />
                </button>
              </ActionTooltip>
              <ActionTooltip label="Next page">
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                  className="flex size-8 items-center justify-center rounded-lg border border-ink/15 bg-white text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <HugeiconsIcon icon={ArrowRight02Icon} size={15} strokeWidth={1.7} />
                </button>
              </ActionTooltip>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
