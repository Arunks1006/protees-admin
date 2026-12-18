"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft02Icon,
  ArrowUpRight01Icon,
  CheckmarkCircle01Icon,
} from "@hugeicons/core-free-icons";
import { ProductThumb } from "@/components/product-thumb";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdmin } from "@/lib/admin-store";
import { rupee, type RecentWhatsAppOrder } from "@/lib/catalog-seed";
import {
  ALLOWED_STATUS_TRANSITIONS,
  ORDER_STATUS_ITEMS,
  STATUS_DOT,
  buildOrderReplyUrl,
} from "@/lib/order-helpers";

const labelCls = "text-xs font-medium text-ink/65";
const inputCls =
  "mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink";

function formatFullDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function OrderFulfillmentForm({
  order,
  onSave,
}: {
  order: RecentWhatsAppOrder;
  onSave: (patch: { note?: string; tracking?: RecentWhatsAppOrder["tracking"] }) => Promise<void>;
}) {
  const [courier, setCourier] = useState(order.tracking?.courier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(order.tracking?.trackingNumber ?? "");
  const [trackingUrl, setTrackingUrl] = useState(order.tracking?.trackingUrl ?? "");
  const [note, setNote] = useState(order.note ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError("");
    setSaved(false);

    const cleanUrl = trackingUrl.trim();
    if (cleanUrl) {
      try {
        const parsed = new URL(cleanUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setError("Tracking link must start with https:// or http://.");
          return;
        }
      } catch {
        setError("Enter a valid tracking URL.");
        return;
      }
    }

    const cleanCourier = courier.trim();
    const cleanNum = trackingNumber.trim();
    const cleanNote = note.trim();

    setSaving(true);
    try {
      await onSave({
        ...(cleanNote ? { note: cleanNote } : {}),
        ...(cleanCourier || cleanNum || cleanUrl
          ? {
              tracking: {
                ...(cleanCourier ? { courier: cleanCourier } : {}),
                ...(cleanNum ? { trackingNumber: cleanNum } : {}),
                ...(cleanUrl ? { trackingUrl: cleanUrl } : {}),
              },
            }
          : {}),
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save order details.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-ink/8 bg-white p-6">
      <h2 className="text-base font-semibold text-ink">Dispatch tracking &amp; notes</h2>
      <p className="mt-0.5 text-xs text-ink/50">
        Courier details also appear in customer order tracking.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="detail-courier" className={labelCls}>
            Courier partner
          </label>
          <input
            id="detail-courier"
            type="text"
            value={courier}
            onChange={(e) => {
              setCourier(e.target.value);
              setSaved(false);
            }}
            placeholder="e.g. Delhivery / Blue Dart"
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="detail-track-num" className={labelCls}>
            Tracking number
          </label>
          <input
            id="detail-track-num"
            type="text"
            value={trackingNumber}
            onChange={(e) => {
              setTrackingNumber(e.target.value);
              setSaved(false);
            }}
            placeholder="e.g. AWB123456789"
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="detail-track-url" className={labelCls}>
            Tracking link (optional)
          </label>
          <input
            id="detail-track-url"
            type="url"
            value={trackingUrl}
            onChange={(e) => {
              setTrackingUrl(e.target.value);
              setSaved(false);
            }}
            placeholder="https://tracking.example.com/..."
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="detail-note" className={labelCls}>
            Order note
          </label>
          <textarea
            id="detail-note"
            rows={3}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setSaved(false);
            }}
            placeholder="Payment reference, customer instructions, or dispatch note..."
            className="mt-1.5 w-full resize-none rounded-lg border border-ink/15 bg-white p-3.5 text-sm text-ink outline-none focus:border-ink"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-ink/8 pt-4">
        <button
          type="submit"
          disabled={saving}
          className="h-9 rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save details"}
        </button>
        {saved && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} strokeWidth={1.8} />
            Details saved
          </p>
        )}
      </div>
    </form>
  );
}

export function OrderDetailsView() {
  const params = useParams<{ id: string }>();
  const rawOrderId = params?.id ? decodeURIComponent(params.id) : "";

  const { ready, orders, settings, products, updateOrderStatus, findOrderById } = useAdmin();
  const [fallbackOrder, setFallbackOrder] = useState<RecentWhatsAppOrder | null>(null);
  const [lookupDone, setLookupDone] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");

  const cachedOrder = orders.find((o) => o.id.toUpperCase() === rawOrderId.toUpperCase()) ?? null;

  useEffect(() => {
    if (!ready || !rawOrderId || cachedOrder) return;
    let active = true;
    (async () => {
      try {
        const fetched = await findOrderById(rawOrderId);
        if (active) setFallbackOrder(fetched);
      } finally {
        if (active) setLookupDone(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [ready, rawOrderId, cachedOrder, findOrderById]);

  const order = cachedOrder ?? fallbackOrder;
  const loading = !ready || (!cachedOrder && !lookupDone);

  const handleStatusChange = async (nextStatus: RecentWhatsAppOrder["status"]) => {
    if (!order || nextStatus === order.status || updatingStatus) return;
    setStatusError("");
    setUpdatingStatus(true);
    try {
      await updateOrderStatus(order.id, nextStatus);
      if (!cachedOrder) {
        const refreshed = await findOrderById(order.id);
        if (refreshed) setFallbackOrder(refreshed);
      }
    } catch (err) {
      setStatusError(
        err instanceof Error ? err.message : `Could not update status for ${order.id}.`,
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="h-16 animate-pulse rounded-xl bg-white" />
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="h-80 animate-pulse rounded-xl bg-white" />
          <div className="h-80 animate-pulse rounded-xl bg-white" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl rounded-xl border border-ink/8 bg-white px-6 py-16 text-center">
        <p className="text-lg font-semibold text-ink">Order not found</p>
        <p className="mt-1 text-sm text-ink/55">
          No order matched reference <span className="font-mono text-ink">{rawOrderId}</span>.
        </p>
        <Link
          href="/orders"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} size={14} strokeWidth={1.7} /> Back to orders
        </Link>
      </div>
    );
  }

  const replyUrl = buildOrderReplyUrl(order, settings);
  const history = [...(order.statusHistory ?? [])].reverse();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <Link
            href="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/55 transition hover:text-ink"
          >
            <HugeiconsIcon icon={ArrowLeft02Icon} size={14} strokeWidth={1.7} /> Back to orders
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Order {order.id}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3 py-1 text-xs font-medium text-ink">
              <span className={`size-2 rounded-full ${STATUS_DOT[order.status]}`} />
              {order.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-ink/50">
            Placed {formatFullDate(order.createdAt)} · {order.payment}
            {order.status === "Enquiry" && order.expiresAt
              ? ` · Expires ${formatFullDate(order.expiresAt)}`
              : ""}
            {order.confirmedAt ? ` · Confirmed ${formatFullDate(order.confirmedAt)}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            items={ORDER_STATUS_ITEMS}
            value={order.status}
            disabled={updatingStatus}
            onValueChange={(value) => {
              if (value) void handleStatusChange(value as RecentWhatsAppOrder["status"]);
            }}
          >
            <SelectTrigger
              aria-label={`Order status for ${order.id}`}
              className="h-10 gap-2 rounded-lg border-ink/15 bg-white px-3.5 text-xs font-medium"
            >
              <span className={`size-1.5 shrink-0 rounded-full ${STATUS_DOT[order.status]}`} />
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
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

          {replyUrl ? (
            <a
              href={replyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85"
            >
              Reply on WhatsApp <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={1.7} />
            </a>
          ) : (
            <span className="inline-flex h-10 cursor-not-allowed items-center rounded-lg border border-ink/10 bg-[#fafafa] px-4 text-xs font-medium text-ink/40">
              No customer phone
            </span>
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

      {/* Main Content */}
      <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div className="space-y-6">
          {/* Items & Pricing */}
          <section className="rounded-xl border border-ink/8 bg-white p-6">
            <h2 className="text-base font-semibold text-ink">
              Items ordered ({order.items?.length ?? 1})
            </h2>

            {order.items && order.items.length > 0 ? (
              <ul className="mt-4 divide-y divide-ink/8">
                {order.items.map((item, idx) => {
                  const catalogMatch = products.find((p) => p.slug === item.slug);
                  const thumbSrc = item.image || catalogMatch?.image || "";
                  return (
                    <li key={`${item.slug}-${idx}`} className="flex items-center gap-4 py-4 first:pt-0">
                      <div className="relative aspect-3/4 w-14 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-paper">
                        <ProductThumb src={thumbSrc} alt={item.name} sizes="56px" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink">{item.name}</p>
                        <p className="mt-0.5 text-xs text-ink/55">
                          Shade: {item.colour} · Size: {item.size}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink/40">/{item.slug}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold tabular-nums text-ink">
                          {rupee(item.lineTotal)}
                        </p>
                        <p className="mt-0.5 text-xs tabular-nums text-ink/50">
                          {rupee(item.price)} × {item.qty}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink/70">{order.itemsSummary}</p>
            )}

            <div className="mt-4 space-y-2 border-t border-ink/8 pt-4 text-sm">
              {order.subtotal !== undefined && (
                <div className="flex justify-between text-ink/65">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{rupee(order.subtotal)}</span>
                </div>
              )}
              {order.shipping !== undefined && (
                <div className="flex justify-between text-ink/65">
                  <span>Shipping</span>
                  <span className="tabular-nums">
                    {order.shipping ? rupee(order.shipping) : "Free"}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-ink/65">
                <span>Payment method</span>
                <span>{order.payment}</span>
              </div>
              <div className="flex justify-between border-t border-ink/8 pt-2.5 text-base font-semibold text-ink">
                <span>Total</span>
                <span className="tabular-nums">{rupee(order.total)}</span>
              </div>
            </div>
          </section>

          {/* Status History */}
          <section className="rounded-xl border border-ink/8 bg-white p-6">
            <h2 className="text-base font-semibold text-ink">Status timeline</h2>
            {history.length > 0 ? (
              <ul className="mt-4 space-y-3">
                {history.map((entry, idx) => (
                  <li
                    key={`${entry.status}-${entry.at}-${idx}`}
                    className="flex items-start justify-between gap-4 rounded-lg border border-ink/8 bg-[#fafafa] px-4 py-3 text-xs"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${STATUS_DOT[entry.status]}`} />
                      <div>
                        <p className="font-semibold text-ink">{entry.status}</p>
                        {entry.note && <p className="mt-0.5 text-ink/65">{entry.note}</p>}
                        {entry.updatedBy && (
                          <p className="mt-0.5 text-[11px] text-ink/45">By {entry.updatedBy}</p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 tabular-nums text-ink/45">
                      {formatFullDate(entry.at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-ink/50">
                Current status: {order.status} ({order.date})
              </p>
            )}
          </section>
        </div>

        {/* Right Column */}
        <aside className="space-y-6">
          <section className="rounded-xl border border-ink/8 bg-white p-6">
            <h2 className="text-base font-semibold text-ink">Customer &amp; delivery address</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-ink/45">Customer</dt>
                <dd className="mt-0.5 text-sm font-medium text-ink">{order.customer}</dd>
              </div>
              <div>
                <dt className="text-ink/45">Mobile number</dt>
                <dd className="mt-0.5 font-medium text-ink">{order.phone || "—"}</dd>
              </div>
              {order.email && (
                <div>
                  <dt className="text-ink/45">Email</dt>
                  <dd className="mt-0.5 text-ink/80">{order.email}</dd>
                </div>
              )}
              <div className="border-t border-ink/8 pt-3">
                <dt className="text-ink/45">
                  Delivery address{order.addressLabel ? ` (${order.addressLabel})` : ""}
                </dt>
                {order.recipient && (
                  <dd className="mt-1 font-medium text-ink">
                    {order.recipient}
                    {order.addressPhone && order.addressPhone !== order.phone
                      ? ` · ${order.addressPhone}`
                      : ""}
                  </dd>
                )}
                <dd className="mt-0.5 leading-relaxed text-ink/70">
                  {order.addressSummary || order.city}
                </dd>
              </div>
            </dl>
          </section>

          <OrderFulfillmentForm
            key={`${order.id}-${order.updatedAt ?? order.date}`}
            order={order}
            onSave={async (patch) => {
              await updateOrderStatus(order.id, order.status, patch);
              if (!cachedOrder) {
                const refreshed = await findOrderById(order.id);
                if (refreshed) setFallbackOrder(refreshed);
              }
            }}
          />
        </aside>
      </div>
    </div>
  );
}
