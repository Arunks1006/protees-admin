"use client";

import { useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkCircle01Icon, RotateLeft01Icon, WhatsappIcon } from "@hugeicons/core-free-icons";
import {
  DEFAULT_WHATSAPP_TEMPLATES,
  renderWhatsAppTemplate,
  type WhatsAppTemplates,
} from "@/lib/catalog-seed";

type TemplateKey = keyof WhatsAppTemplates;

const TEMPLATE_ITEMS: Array<{
  key: TemplateKey;
  label: string;
  trigger: string;
  tokens: string[];
  rows: number;
  preserveTrailingSpace?: boolean;
}> = [
  {
    key: "orderCheckout",
    label: "Order checkout",
    trigger: "Sent when a customer completes bag checkout and redirects to WhatsApp.",
    tokens: [
      "{{brand}}",
      "{{orderId}}",
      "{{placedLine}}",
      "{{totalUnits}}",
      "{{unitLabel}}",
      "{{itemsList}}",
      "{{subtotal}}",
      "{{shipping}}",
      "{{total}}",
      "{{customerSection}}",
      "{{addressSection}}",
      "{{noteSection}}",
      "{{paymentSummary}}",
    ],
    rows: 10,
  },
  {
    key: "returnRequest",
    label: "Returns & exchange form",
    trigger: "Submitted from the storefront Returns & Exchange page.",
    tokens: [
      "{{brand}}",
      "{{requestTypeUpper}}",
      "{{orderId}}",
      "{{requestType}}",
      "{{itemName}}",
      "{{sizeLines}}",
      "{{customerName}}",
      "{{phone}}",
      "{{pickupAddress}}",
      "{{notesSection}}",
    ],
    rows: 9,
  },
  {
    key: "exchangeInquiry",
    label: "7-day exchange inquiry",
    trigger: "Opened from the 7-day exchange button inside customer order history.",
    tokens: ["{{brand}}", "{{brandName}}", "{{orderId}}", "{{exchangeDays}}"],
    rows: 5,
  },
  {
    key: "orderInquiry",
    label: "Order follow-up",
    trigger: "Opened when customers click Follow up on a past WhatsApp order.",
    tokens: ["{{brand}}", "{{brandName}}", "{{orderId}}"],
    rows: 5,
  },
  {
    key: "supportInquiry",
    label: "Customer support",
    trigger: "Used by the floating WhatsApp button, FAQ support CTA, footer, and profile care desk.",
    tokens: ["{{brand}}", "{{brandName}}"],
    rows: 4,
  },
  {
    key: "adminOrderReply",
    label: "Admin order reply",
    trigger: "Pre-filled when replying to an order from the Admin Order Desk.",
    tokens: ["{{customerName}}", "{{brandName}}", "{{orderId}}", "{{itemsSummary}}", "{{total}}", "{{status}}"],
    rows: 3,
    preserveTrailingSpace: true,
  },
];

export function WhatsAppTemplatesSection({
  value,
  brandName,
  exchangeDays,
  onChange,
  onSave,
  saving = false,
  saved = false,
  error = "",
}: {
  value: WhatsAppTemplates;
  brandName: string;
  exchangeDays: number;
  onChange: (next: WhatsAppTemplates) => void;
  onSave?: () => void | Promise<void>;
  saving?: boolean;
  saved?: boolean;
  error?: string;
}) {
  const [activeKey, setActiveKey] = useState<TemplateKey>("orderCheckout");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const meta = TEMPLATE_ITEMS.find((item) => item.key === activeKey) ?? TEMPLATE_ITEMS[0];
  const currentText = value[activeKey];
  const defaultText = DEFAULT_WHATSAPP_TEMPLATES[activeKey];
  const isModified = currentText !== defaultText;

  const sampleVars = useMemo<Record<string, string | number>>(
    () => ({
      brand: (brandName.trim() || "Protees").toUpperCase(),
      brandName: brandName.trim() || "Protees",
      orderId: "PRO-84K2M",
      placedLine: "*Placed:* 16 Dec 2026, 11:15 am IST",
      placedAt: "16 Dec 2026, 11:15 am IST",
      totalUnits: 2,
      unitLabel: "items",
      itemsList: "1. *Classic Pique Cotton Polo*\n   Variant: Black | Size: L\n   Qty: 2 × ₹1,299 = *₹2,598*",
      subtotal: "₹2,598",
      shipping: "Complimentary",
      total: "₹2,598",
      customerSection: "*CUSTOMER DETAILS*\nName: Arjun Menon\nPhone: 9876543210",
      addressSection: "*DELIVERY ADDRESS (Home)*\nArjun Menon (9876543210)\n14 Anna Salai\nChennai, Tamil Nadu - 600018",
      noteSection: "*ORDER NOTE*\nDeliver after 5 PM",
      paymentSummary: "UPI on WhatsApp / Cash on Delivery confirmation on WhatsApp",
      requestType: "Size Exchange",
      requestTypeUpper: "SIZE EXCHANGE",
      itemName: "Classic Pique Cotton Polo",
      sizeLines: "*Current Size:* M\n*Requested Size:* L",
      currentSize: "M",
      requestedSize: "L",
      customerName: "Arjun Menon",
      phone: "9876543210",
      pickupAddress: "14 Anna Salai, Chennai, Tamil Nadu - 600018",
      notesSection: "*ADDITIONAL DETAILS*\nNeeds slightly relaxed chest fit.",
      exchangeDays: exchangeDays || 7,
      itemsSummary: "Classic Pique Cotton Polo (L) × 2",
      status: "Pending Chat",
    }),
    [brandName, exchangeDays],
  );

  const preview = useMemo(
    () =>
      renderWhatsAppTemplate(currentText, sampleVars, {
        preserveTrailingSpace: meta.preserveTrailingSpace,
      }),
    [currentText, sampleVars, meta.preserveTrailingSpace],
  );

  const insertToken = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange({ ...value, [activeKey]: `${currentText}${token}` });
      return;
    }
    const start = el.selectionStart ?? currentText.length;
    const end = el.selectionEnd ?? currentText.length;
    const updated = `${currentText.slice(0, start)}${token}${currentText.slice(end)}`;
    onChange({ ...value, [activeKey]: updated });
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <section className="rounded-xl border border-ink/8 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 pb-4">
        <div>
          <h2 className="text-base font-semibold text-ink">WhatsApp message templates</h2>
          <p className="mt-0.5 text-xs text-ink/50">
            Customize every storefront and order-desk WhatsApp message using dynamic placeholders.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-[#fafafa] px-2.5 py-1 text-[11px] font-medium text-ink/60 ring-1 ring-ink/10">
          <HugeiconsIcon icon={WhatsappIcon} size={13} strokeWidth={1.6} /> 6 templates
        </span>
      </div>

      {/* Selector tabs */}
      <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="WhatsApp templates">
        {TEMPLATE_ITEMS.map((item) => {
          const active = item.key === activeKey;
          const customized = value[item.key] !== DEFAULT_WHATSAPP_TEMPLATES[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveKey(item.key)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                active
                  ? "border-ink bg-ink text-white"
                  : "border-ink/12 bg-white text-ink/65 hover:border-ink/30 hover:text-ink"
              }`}
            >
              <span>{item.label}</span>
              {customized && (
                <span
                  aria-label="Customized"
                  className={`size-1.5 rounded-full ${active ? "bg-sun-400" : "bg-ink/45"}`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-ink/60">{meta.trigger}</p>
          {isModified && (
            <button
              type="button"
              onClick={() => onChange({ ...value, [activeKey]: defaultText })}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-ink/12 px-2.5 text-[11px] font-medium text-ink/65 transition hover:border-ink/35 hover:text-ink"
            >
              <HugeiconsIcon icon={RotateLeft01Icon} size={12} strokeWidth={1.7} /> Reset default
            </button>
          )}
        </div>

        <div>
          <label htmlFor={`wa-tpl-${meta.key}`} className="text-xs font-medium text-ink/65">
            Message template
          </label>
          <textarea
            ref={textareaRef}
            id={`wa-tpl-${meta.key}`}
            rows={meta.rows}
            value={currentText}
            onChange={(e) => onChange({ ...value, [activeKey]: e.target.value })}
            className="mt-1.5 w-full resize-y rounded-lg border border-ink/15 bg-white p-3.5 font-mono text-xs leading-relaxed text-ink outline-none focus:border-ink"
          />
        </div>

        <div>
          <p className="text-[11px] font-medium text-ink/50">Click to insert variable</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {meta.tokens.map((token) => (
              <button
                key={token}
                type="button"
                onClick={() => insertToken(token)}
                className="rounded-md border border-ink/12 bg-[#fafafa] px-2 py-1 font-mono text-[11px] text-ink/75 transition hover:border-ink/35 hover:text-ink"
              >
                {token}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-ink/10 bg-[#fafafa] p-3.5">
          <p className="text-[11px] font-semibold text-ink/55">Sample WhatsApp preview</p>
          <pre className="mt-2 whitespace-pre-wrap font-sans text-xs leading-relaxed text-ink/80">
            {preview}
          </pre>
        </div>

        {onSave && (
          <div className="border-t border-ink/8 pt-4">
            {error && (
              <p role="alert" className="mb-3 text-xs font-medium text-red-600">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => void onSave()}
                className="inline-flex h-9 items-center rounded-lg bg-ink px-5 text-xs font-medium text-white transition hover:bg-ink/85 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save templates"}
              </button>
              {saved && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} strokeWidth={1.8} /> Templates saved
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
