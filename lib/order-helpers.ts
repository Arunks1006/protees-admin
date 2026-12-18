import {
  DEFAULT_WHATSAPP_TEMPLATES,
  renderWhatsAppTemplate,
  rupee,
  type RecentWhatsAppOrder,
  type StoreSettings,
} from "@/lib/catalog-seed";

export const STATUS_DOT: Record<RecentWhatsAppOrder["status"], string> = {
  Enquiry: "bg-amber-500",
  Confirmed: "bg-royal-700",
  Delivered: "bg-emerald-700",
  Cancelled: "bg-red-500",
};

export const ORDER_STATUS_ITEMS: Array<{ value: RecentWhatsAppOrder["status"]; label: string }> = [
  { value: "Enquiry", label: "Enquiry" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
];

export const ALLOWED_STATUS_TRANSITIONS: Record<
  RecentWhatsAppOrder["status"],
  RecentWhatsAppOrder["status"][]
> = {
  Enquiry: ["Confirmed", "Cancelled"],
  Confirmed: ["Delivered", "Cancelled"],
  Delivered: [],
  Cancelled: ["Confirmed"],
};

export function normalizeOrderStatus(raw: string): RecentWhatsAppOrder["status"] {
  if (raw === "Confirmed" || raw === "Dispatched") return "Confirmed";
  if (raw === "Delivered") return "Delivered";
  if (raw === "Cancelled" || raw === "Expired") return "Cancelled";
  return "Enquiry";
}

export function toWhatsAppPhone(rawPhone?: string): string {
  const digits = (rawPhone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits.length < 10 || digits.length > 15) return "";
  return digits.length === 10 ? `91${digits}` : digits;
}

export function buildOrderReplyUrl(
  order: RecentWhatsAppOrder,
  settings: Pick<StoreSettings, "brandName" | "whatsappTemplates">,
): string | null {
  const customerWhatsAppNumber = toWhatsAppPhone(order.phone);
  if (!customerWhatsAppNumber) return null;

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
  return `https://wa.me/${customerWhatsAppNumber}?text=${encodeURIComponent(msg)}`;
}
