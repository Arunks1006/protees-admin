"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Cancel01Icon, CheckmarkCircle01Icon, WhatsappIcon } from "@hugeicons/core-free-icons";
import { AdminCredentialsCard } from "@/components/admin-credentials-card";
import { ShadeCreator } from "@/components/shade-creator";
import { WhatsAppTemplatesSection } from "@/components/whatsapp-templates-section";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActionTooltip } from "@/components/ui/tooltip";
import { useAdmin } from "@/lib/admin-store";
import { DEFAULT_WHATSAPP_TEMPLATES, type AdminProduct, type StoreSettings } from "@/lib/catalog-seed";

const labelCls = "text-xs font-medium text-ink/65";
const inputCls =
  "mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink";

type SectionKey = "brand" | "desk" | "templates";

function SectionSaveBar({
  label,
  saving,
  saved,
  savedText,
  error,
}: {
  label: string;
  saving: boolean;
  saved: boolean;
  savedText: string;
  error: string;
}) {
  return (
    <div className="mt-5 border-t border-ink/8 pt-4">
      {error && (
        <p role="alert" className="mb-3 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 items-center rounded-lg bg-ink px-5 text-xs font-medium text-white transition hover:bg-ink/85 disabled:opacity-60"
        >
          {saving ? "Saving..." : label}
        </button>
        {saved && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} strokeWidth={1.8} /> {savedText}
          </p>
        )}
      </div>
    </div>
  );
}

function SettingsForm({
  settings,
  products,
  onSave,
}: {
  settings: StoreSettings;
  products: AdminProduct[];
  onSave: (patch: Partial<StoreSettings>) => Promise<void> | void;
}) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [savingSection, setSavingSection] = useState<SectionKey | null>(null);
  const [savedSection, setSavedSection] = useState<Record<SectionKey, boolean>>({
    brand: false,
    desk: false,
    templates: false,
  });
  const [sectionErrors, setSectionErrors] = useState<Record<SectionKey, string>>({
    brand: "",
    desk: "",
    templates: "",
  });

  const activeProducts = products.filter((p) => p.active);
  const spotlightItems = [
    { value: "auto", label: "Automatic (first active product)" },
    ...activeProducts.map((p) => ({ value: p.slug, label: p.name })),
  ];

  const set = <K extends keyof StoreSettings>(section: SectionKey, key: K, value: StoreSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSavedSection((prev) => ({ ...prev, [section]: false }));
    setSectionErrors((prev) => ({ ...prev, [section]: "" }));
  };

  const runSectionSave = async (section: SectionKey, patch: Partial<StoreSettings>) => {
    setSavingSection(section);
    setSectionErrors((prev) => ({ ...prev, [section]: "" }));
    try {
      await onSave(patch);
      setSavedSection((prev) => ({ ...prev, [section]: true }));
    } catch (err) {
      setSectionErrors((prev) => ({
        ...prev,
        [section]: err instanceof Error ? err.message : "Could not save changes.",
      }));
    } finally {
      setSavingSection(null);
    }
  };

  const submitBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.brandName.trim()) {
      setSectionErrors((prev) => ({ ...prev, brand: "Please enter a brand name." }));
      return;
    }
    await runSectionSave("brand", {
      brandName: form.brandName.trim(),
      instagramHandle: form.instagramHandle.trim(),
      supportEmail: form.supportEmail.trim(),
      location: form.location.trim(),
      tagline: form.tagline.trim(),
      productOfTheWeekSlug: form.productOfTheWeekSlug ?? "",
    });
  };

  const submitDesk = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = form.whatsappNumber.replace(/\D/g, "");
    if (digits.length < 10) {
      setSectionErrors((prev) => ({
        ...prev,
        desk: "Please enter a valid WhatsApp number with country code (e.g. 919080899255).",
      }));
      return;
    }
    await runSectionSave("desk", {
      whatsappNumber: digits,
      supportHours: form.supportHours.trim(),
      codEnabled: form.codEnabled,
      upiOnWhatsAppEnabled: form.upiOnWhatsAppEnabled,
    });
  };

  const submitTemplates = async () => {
    const templates = { ...DEFAULT_WHATSAPP_TEMPLATES, ...form.whatsappTemplates };
    for (const [key, val] of Object.entries(templates)) {
      if (!val.trim()) {
        setSectionErrors((prev) => ({
          ...prev,
          templates: `WhatsApp template "${key}" cannot be empty.`,
        }));
        return;
      }
    }
    await runSectionSave("templates", { whatsappTemplates: templates });
  };

  return (
    <div className="space-y-6">
      {/* Brand identity */}
      <form onSubmit={submitBrand} className="rounded-xl border border-ink/8 bg-white p-6">
        <div className="border-b border-ink/8 pb-4">
          <h2 className="text-base font-semibold text-ink">Brand &amp; contact details</h2>
          <p className="mt-0.5 text-xs text-ink/50">Displayed across header, footer, and customer care pages.</p>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-brand" className={labelCls}>
              Brand name
            </label>
            <input
              id="set-brand"
              type="text"
              value={form.brandName}
              onChange={(e) => set("brand", "brandName", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="set-ig" className={labelCls}>
              Instagram handle
            </label>
            <input
              id="set-ig"
              type="text"
              value={form.instagramHandle}
              onChange={(e) => set("brand", "instagramHandle", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="set-email" className={labelCls}>
              Support email
            </label>
            <input
              id="set-email"
              type="email"
              value={form.supportEmail}
              onChange={(e) => set("brand", "supportEmail", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="set-location" className={labelCls}>
              Location
            </label>
            <input
              id="set-location"
              type="text"
              value={form.location}
              onChange={(e) => set("brand", "location", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-tagline" className={labelCls}>
              Footer tagline
            </label>
            <input
              id="set-tagline"
              type="text"
              value={form.tagline}
              onChange={(e) => set("brand", "tagline", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="set-potw" className={labelCls}>
              Product of the week
            </label>
            <div className="mt-1.5">
              <Select
                items={spotlightItems}
                value={form.productOfTheWeekSlug || "auto"}
                onValueChange={(value) => {
                  if (value === null) return;
                  set("brand", "productOfTheWeekSlug", value === "auto" ? undefined : value);
                }}
              >
                <SelectTrigger id="set-potw" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Featured homepage product</SelectLabel>
                    {spotlightItems.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <p className="mt-1 text-[11px] text-ink/45">
              Choose which active catalog item appears in the Product of the week section on the storefront homepage.
            </p>
          </div>
        </div>

        <SectionSaveBar
          label="Save brand details"
          saving={savingSection === "brand"}
          saved={savedSection.brand}
          savedText="Brand details saved"
          error={sectionErrors.brand}
        />
      </form>

      {/* WhatsApp Order Desk */}
      <form onSubmit={submitDesk} className="rounded-xl border border-ink/8 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 pb-4">
          <div>
            <h2 className="text-base font-semibold text-ink">WhatsApp order desk</h2>
            <p className="mt-0.5 text-xs text-ink/50">Target number and payment options for WhatsApp checkout.</p>
          </div>
          <a
            href={`https://wa.me/${form.whatsappNumber.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink/65 hover:text-ink"
          >
            <HugeiconsIcon icon={WhatsappIcon} size={14} strokeWidth={1.6} /> Test link
          </a>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="set-wa" className={labelCls}>
              WhatsApp Business number
            </label>
            <input
              id="set-wa"
              type="text"
              value={form.whatsappNumber}
              onChange={(e) => set("desk", "whatsappNumber", e.target.value)}
              placeholder="919080899255"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="set-hours" className={labelCls}>
              Care desk hours
            </label>
            <input
              id="set-hours"
              type="text"
              value={form.supportHours}
              onChange={(e) => set("desk", "supportHours", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink/10 bg-[#fafafa] p-3.5">
            <input
              type="checkbox"
              checked={form.codEnabled}
              onChange={(e) => set("desk", "codEnabled", e.target.checked)}
              className="mt-0.5 size-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-medium text-ink">Cash on Delivery (COD)</span>
              <span className="mt-0.5 block text-xs text-ink/50">Offer pan-India COD confirmation on WhatsApp.</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink/10 bg-[#fafafa] p-3.5">
            <input
              type="checkbox"
              checked={form.upiOnWhatsAppEnabled}
              onChange={(e) => set("desk", "upiOnWhatsAppEnabled", e.target.checked)}
              className="mt-0.5 size-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-medium text-ink">UPI on WhatsApp</span>
              <span className="mt-0.5 block text-xs text-ink/50">Share payment link/QR directly in the order chat.</span>
            </span>
          </label>
        </div>

        <SectionSaveBar
          label="Save order desk"
          saving={savingSection === "desk"}
          saved={savedSection.desk}
          savedText="Order desk saved"
          error={sectionErrors.desk}
        />
      </form>

      <WhatsAppTemplatesSection
        value={{ ...DEFAULT_WHATSAPP_TEMPLATES, ...form.whatsappTemplates }}
        brandName={form.brandName}
        exchangeDays={form.exchangeWindowDays}
        onChange={(nextTemplates) => set("templates", "whatsappTemplates", nextTemplates)}
        onSave={submitTemplates}
        saving={savingSection === "templates"}
        saved={savedSection.templates}
        error={sectionErrors.templates}
      />
    </div>
  );
}

export function SettingsView() {
  const { ready, settings, products, shades, addShade, removeShade, updateSettings } = useAdmin();
  const [showShadeCreator, setShowShadeCreator] = useState(false);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      {/* Header */}
      <div className="border-b border-ink/8 pb-6">
        <p className="text-xs font-medium text-ink/45">Configuration</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Store settings</h1>
        <p className="mt-1 text-sm text-ink/55">
          Brand identity, WhatsApp Business checkout details, admin credentials, and catalog defaults.
        </p>
      </div>

      {!ready ? (
        <div className="h-72 animate-pulse rounded-xl bg-white" aria-label="Loading settings" />
      ) : (
        <div className="space-y-6">
          <SettingsForm
            key={ready ? "ready" : "ssr"}
            settings={settings}
            products={products}
            onSave={updateSettings}
          />

          <div className="rounded-xl border border-ink/8 bg-white p-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-ink">Fabric shade card</h2>
                <p className="mt-0.5 text-xs text-ink/50">{shades.length} available fabric shades</p>
              </div>
              <button
                type="button"
                onClick={() => setShowShadeCreator((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-ink/12 bg-white px-2.5 py-1 text-[11px] font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink"
              >
                <HugeiconsIcon icon={Add01Icon} size={12} strokeWidth={2} />
                {showShadeCreator ? "Close" : "New color"}
              </button>
            </div>
            {showShadeCreator && (
              <ShadeCreator
                existingShades={shades}
                onAdd={(s) => {
                  addShade(s);
                  setShowShadeCreator(false);
                }}
                onCancel={() => setShowShadeCreator(false)}
              />
            )}
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {shades.map((s) => (
                <li key={s.name} className="group flex items-center justify-between gap-2 rounded-lg border border-ink/8 bg-[#fafafa] px-2.5 py-2">
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className="size-3.5 shrink-0 rounded-full ring-1 ring-ink/15" style={{ background: s.hex }} />
                    <span className="min-w-0 truncate text-xs font-medium text-ink">{s.name}</span>
                  </span>
                  {shades.length > 1 && (
                    <ActionTooltip label={`Remove ${s.name}`}>
                      <button
                        type="button"
                        onClick={() => removeShade(s.name)}
                        aria-label={`Remove ${s.name} color`}
                        className="flex size-5 shrink-0 items-center justify-center rounded text-ink/35 transition hover:text-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                      >
                        <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
                      </button>
                    </ActionTooltip>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <AdminCredentialsCard />
        </div>
      )}
    </div>
  );
}
