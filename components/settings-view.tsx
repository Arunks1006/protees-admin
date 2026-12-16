"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Cancel01Icon, CheckmarkCircle01Icon, WhatsappIcon } from "@hugeicons/core-free-icons";
import { AdminCredentialsCard } from "@/components/admin-credentials-card";
import { CategoryCreator } from "@/components/category-creator";
import { ShadeCreator } from "@/components/shade-creator";
import { ActionTooltip } from "@/components/ui/tooltip";
import { useAdmin } from "@/lib/admin-store";
import { type StoreSettings } from "@/lib/catalog-seed";

const labelCls = "text-xs font-medium text-ink/65";
const inputCls =
  "mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink";

function SettingsForm({
  settings,
  onSave,
}: {
  settings: StoreSettings;
  onSave: (patch: Partial<StoreSettings>) => void;
}) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const set = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = form.whatsappNumber.replace(/\D/g, "");
    if (!form.brandName.trim() || digits.length < 10) {
      setError("Please enter a brand name and a valid WhatsApp number with country code (e.g. 919080899255).");
      return;
    }
    setError("");
    onSave({
      ...form,
      brandName: form.brandName.trim(),
      whatsappNumber: digits,
      supportEmail: form.supportEmail.trim(),
      supportHours: form.supportHours.trim(),
      location: form.location.trim(),
      instagramHandle: form.instagramHandle.trim(),
    });
    setSaved(true);
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      {/* Brand identity */}
      <section className="rounded-xl border border-ink/8 bg-white p-6">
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
              onChange={(e) => set("brandName", e.target.value)}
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
              onChange={(e) => set("instagramHandle", e.target.value)}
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
              onChange={(e) => set("supportEmail", e.target.value)}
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
              onChange={(e) => set("location", e.target.value)}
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
              onChange={(e) => set("tagline", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* WhatsApp Order Desk */}
      <section className="rounded-xl border border-ink/8 bg-white p-6">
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
              onChange={(e) => set("whatsappNumber", e.target.value)}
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
              onChange={(e) => set("supportHours", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-ink/10 bg-[#fafafa] p-3.5">
            <input
              type="checkbox"
              checked={form.codEnabled}
              onChange={(e) => set("codEnabled", e.target.checked)}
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
              onChange={(e) => set("upiOnWhatsAppEnabled", e.target.checked)}
              className="mt-0.5 size-4 accent-ink"
            />
            <span>
              <span className="block text-sm font-medium text-ink">UPI on WhatsApp</span>
              <span className="mt-0.5 block text-xs text-ink/50">Share payment link/QR directly in the order chat.</span>
            </span>
          </label>
        </div>
      </section>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-600">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          className="inline-flex h-10 items-center rounded-lg bg-ink px-6 text-xs font-medium text-white transition hover:bg-ink/85"
        >
          Save settings
        </button>
        {saved && (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} strokeWidth={1.8} /> Settings saved
          </p>
        )}
      </div>
    </form>
  );
}

export function SettingsView() {
  const { ready, settings, categories, shades, addCategory, addShade, removeShade, updateSettings, resetAll } = useAdmin();
  const [showCategoryCreator, setShowCategoryCreator] = useState(false);
  const [showShadeCreator, setShowShadeCreator] = useState(false);

  return (
    <div className="mx-auto max-w-360 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <p className="text-xs font-medium text-ink/45">Configuration</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Store settings</h1>
          <p className="mt-1 text-sm text-ink/55">
            Brand identity, WhatsApp Business checkout details, admin credentials, and catalog defaults.
          </p>
        </div>

        <button
          type="button"
          onClick={resetAll}
          className="h-9 rounded-lg border border-ink/12 bg-white px-3.5 text-xs font-medium text-ink/65 transition hover:border-red-600 hover:text-red-600"
        >
          Reset demo data
        </button>
      </div>

      {!ready ? (
        <div className="h-72 animate-pulse rounded-xl bg-white" aria-label="Loading settings" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-6">
            <SettingsForm key={ready ? "ready" : "ssr"} settings={settings} onSave={updateSettings} />
            <AdminCredentialsCard />
          </div>

          <aside className="space-y-6">
            <div className="rounded-xl border border-ink/8 bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-ink">Active categories</h2>
                  <p className="mt-0.5 text-xs text-ink/50">{categories.length} storefront collections</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCategoryCreator((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-ink/12 bg-white px-2.5 py-1 text-[11px] font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink"
                >
                  <HugeiconsIcon icon={Add01Icon} size={12} strokeWidth={2} />
                  {showCategoryCreator ? "Close" : "New category"}
                </button>
              </div>
              {showCategoryCreator && (
                <div className="mt-3">
                  <CategoryCreator
                    compact
                    existingCategories={categories}
                    onAdd={(c) => {
                      addCategory(c);
                      setShowCategoryCreator(false);
                    }}
                    onCancel={() => setShowCategoryCreator(false)}
                  />
                </div>
              )}
              <ul className="mt-4 divide-y divide-ink/6">
                {categories.map((c, idx) => (
                  <li key={c.handle} className="py-3">
                    <p className="text-sm font-medium text-ink">
                      <span className="mr-2 text-xs text-ink/35">0{idx + 1}</span>
                      {c.title}
                    </p>
                    <p className="mt-0.5 text-xs text-ink/45">
                      /{c.handle} · {c.note}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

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
              <ul className="mt-4 grid grid-cols-2 gap-2">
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
          </aside>
        </div>
      )}
    </div>
  );
}
