"use client";

import { useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowLeft02Icon,
  ArrowRight02Icon,
  CheckmarkCircle01Icon,
  Delete02Icon,
  ImageUploadIcon,
} from "@hugeicons/core-free-icons";
import { ProductThumb } from "@/components/product-thumb";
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
import {
  HERO_DEFAULT_SLIDES,
  rupee,
  type AdminProduct,
  type HeroSlide,
} from "@/lib/catalog-seed";
import { uploadProductImages } from "@/lib/read-image-file";

const MAX_HERO_SLIDES = 6;
const labelCls = "text-xs font-medium text-ink/65";
const inputCls =
  "mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink";

function HeroEditor({
  initialEyebrow,
  initialSlides,
  activeProducts,
  onSave,
}: {
  initialEyebrow: string;
  initialSlides: HeroSlide[];
  activeProducts: AdminProduct[];
  onSave: (patch: { heroEyebrow: string; heroSlides: HeroSlide[] }) => Promise<void>;
}) {
  const [eyebrow, setEyebrow] = useState(initialEyebrow);
  const [slides, setSlides] = useState<HeroSlide[]>(initialSlides);
  const [activeIndex, setActiveIndex] = useState(0);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1));
  const current = slides[safeIndex];

  const productOptions = useMemo(
    () => activeProducts.map((p) => ({ value: p.slug, label: `${p.name} (${rupee(p.price)})` })),
    [activeProducts],
  );

  const linkedProduct = useMemo(
    () =>
      activeProducts.find((p) => p.slug === current?.productSlug) ??
      activeProducts[0],
    [activeProducts, current?.productSlug],
  );

  const isLinkedMissing =
    Boolean(current?.productSlug) &&
    activeProducts.length > 0 &&
    !activeProducts.some((p) => p.slug === current.productSlug);

  const updateSlide = (idx: number, patch: Partial<HeroSlide>) => {
    setSlides((prev) => prev.map((s, n) => (n === idx ? { ...s, ...patch } : s)));
    setSaved(false);
    setError("");
  };

  const addSlide = () => {
    if (slides.length >= MAX_HERO_SLIDES) return;
    const defaultProduct = activeProducts[slides.length % Math.max(1, activeProducts.length)];
    const next: HeroSlide = {
      word: "New Drop",
      title: defaultProduct?.name || "Featured Essential",
      text:
        defaultProduct?.description ||
        "Heavyweight combed cotton built for structure and everyday comfort.",
      productSlug: defaultProduct?.slug || "",
      cutout: defaultProduct?.image || "",
    };
    setSlides((prev) => [...prev, next]);
    setActiveIndex(slides.length);
    setSaved(false);
    setError("");
  };

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return;
    setSlides((prev) => prev.filter((_, n) => n !== idx));
    setActiveIndex((prevIdx) => Math.max(0, Math.min(prevIdx, slides.length - 2)));
    setSaved(false);
    setError("");
  };

  const moveSlide = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= slides.length) return;
    setSlides((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
    setActiveIndex(target);
    setSaved(false);
  };

  const handleCutoutUpload = async (idx: number, files: FileList | null | undefined) => {
    const file = files?.[0];
    if (!file) return;
    setUploadingIndex(idx);
    setError("");
    try {
      const [uploaded] = await uploadProductImages([file]);
      if (uploaded) {
        updateSlide(idx, { cutout: uploaded.dataUrl });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload hero image.");
    } finally {
      setUploadingIndex(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEyebrow = eyebrow.trim();
    if (!cleanEyebrow) {
      setError("Please enter a hero top badge label (e.g. Season ’26 Collection).");
      return;
    }
    if (activeProducts.length === 0) {
      setError("Activate at least one catalog product before saving hero slides.");
      return;
    }

    const activeSlugSet = new Set(activeProducts.map((p) => p.slug));
    const preparedSlides: HeroSlide[] = [];
    for (let idx = 0; idx < slides.length; idx++) {
      const s = slides[idx];
      const word = s.word.trim();
      const title = s.title.trim();
      const text = s.text.trim();
      const productSlug = s.productSlug.trim();
      const cutout = s.cutout.trim();
      if (!word || !title || !text) {
        setActiveIndex(idx);
        setError(`Slide ${idx + 1} needs a background word, headline title, and description.`);
        return;
      }
      if (!productSlug || !activeSlugSet.has(productSlug)) {
        setActiveIndex(idx);
        setError(`Slide ${idx + 1} needs an active catalog product selected.`);
        return;
      }
      preparedSlides.push({
        word,
        title,
        text,
        productSlug,
        cutout,
      });
    }

    setSaving(true);
    setError("");
    try {
      await onSave({
        heroEyebrow: cleanEyebrow,
        heroSlides: preparedSlides,
      });
      setSlides(preparedSlides);
      setEyebrow(cleanEyebrow);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save hero settings.");
    } finally {
      setSaving(false);
    }
  };

  const previewImageSrc =
    current?.cutout && !current.cutout.startsWith("/placeholder/")
      ? current.cutout
      : (linkedProduct?.image ?? "");

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Hero Banner Badge */}
      <section className="rounded-xl border border-ink/8 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 pb-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Hero header badge</h2>
            <p className="mt-0.5 text-xs text-ink/50">
              Small uppercase collection label shown above the homepage hero stage.
            </p>
          </div>
          <span className="rounded-md bg-[#fafafa] px-2.5 py-1 text-[11px] font-medium text-ink/60 ring-1 ring-ink/10">
            {slides.length} / {MAX_HERO_SLIDES} slides
          </span>
        </div>

        <div className="mt-4 max-w-md">
          <label htmlFor="hero-eyebrow" className={labelCls}>
            Top eyebrow label
          </label>
          <input
            id="hero-eyebrow"
            type="text"
            maxLength={80}
            value={eyebrow}
            onChange={(e) => {
              setEyebrow(e.target.value);
              setSaved(false);
            }}
            placeholder="Season ’26 Collection"
            className={inputCls}
          />
        </div>
      </section>

      {/* Slide Tabs & Active Editor + Preview */}
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl border border-ink/8 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/8 pb-4">
            <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Hero slides">
              {slides.map((s, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={`tab-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveIndex(idx)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                      active
                        ? "border-ink bg-ink text-white"
                        : "border-ink/12 bg-white text-ink/65 hover:border-ink/30 hover:text-ink"
                    }`}
                  >
                    <span className="tabular-nums">{String(idx + 1).padStart(2, "0")}</span>
                    <span className="max-w-24 truncate">{s.word || "Untitled"}</span>
                  </button>
                );
              })}
            </div>

            {slides.length < MAX_HERO_SLIDES && (
              <button
                type="button"
                onClick={addSlide}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 text-xs font-medium text-ink transition hover:border-ink"
              >
                <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.8} />
                Add slide
              </button>
            )}
          </div>

          {current && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-ink">
                  Editing slide {String(safeIndex + 1).padStart(2, "0")}
                </p>
                <div className="flex items-center gap-1.5">
                  <ActionTooltip label="Move slide earlier">
                    <button
                      type="button"
                      disabled={safeIndex === 0}
                      onClick={() => moveSlide(safeIndex, -1)}
                      aria-label="Move slide left"
                      className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/65 transition hover:border-ink/35 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <HugeiconsIcon icon={ArrowLeft02Icon} size={14} strokeWidth={1.7} />
                    </button>
                  </ActionTooltip>
                  <ActionTooltip label="Move slide later">
                    <button
                      type="button"
                      disabled={safeIndex === slides.length - 1}
                      onClick={() => moveSlide(safeIndex, 1)}
                      aria-label="Move slide right"
                      className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/65 transition hover:border-ink/35 hover:text-ink disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <HugeiconsIcon icon={ArrowRight02Icon} size={14} strokeWidth={1.7} />
                    </button>
                  </ActionTooltip>
                  <ActionTooltip label={slides.length <= 1 ? "At least one slide is required" : "Remove slide"}>
                    <button
                      type="button"
                      disabled={slides.length <= 1}
                      onClick={() => removeSlide(safeIndex)}
                      aria-label={`Remove slide ${safeIndex + 1}`}
                      className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/50 transition hover:border-red-600 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.7} />
                    </button>
                  </ActionTooltip>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="slide-word" className={labelCls}>
                    Background display word
                  </label>
                  <input
                    id="slide-word"
                    type="text"
                    maxLength={40}
                    value={current.word}
                    onChange={(e) => updateSlide(safeIndex, { word: e.target.value })}
                    placeholder="e.g. Oversized"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label htmlFor="slide-title" className={labelCls}>
                    Editorial headline
                  </label>
                  <input
                    id="slide-title"
                    type="text"
                    maxLength={80}
                    value={current.title}
                    onChange={(e) => updateSlide(safeIndex, { title: e.target.value })}
                    placeholder="e.g. The Heavyweight"
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="slide-text" className={labelCls}>
                  Description copy
                </label>
                <textarea
                  id="slide-text"
                  rows={2}
                  maxLength={240}
                  value={current.text}
                  onChange={(e) => updateSlide(safeIndex, { text: e.target.value })}
                  placeholder="240 GSM drop-shoulder cotton with a structured drape that holds its shape."
                  className="mt-1.5 w-full resize-none rounded-lg border border-ink/15 bg-white p-3 text-sm text-ink outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="slide-product" className={labelCls}>
                  Linked catalog product
                </label>
                <div className="mt-1.5">
                  <Select
                    items={productOptions}
                    value={isLinkedMissing ? "" : current.productSlug}
                    onValueChange={(value) => {
                      if (value) updateSlide(safeIndex, { productSlug: value });
                    }}
                  >
                    <SelectTrigger id="slide-product" className="w-full">
                      <SelectValue placeholder="Choose an active product…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Active products</SelectLabel>
                        {productOptions.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                {isLinkedMissing && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700">
                    Previously linked product &ldquo;{current.productSlug}&rdquo; is no longer active. Pick an active product above before saving.
                  </p>
                )}
              </div>

              <div>
                <p className={labelCls}>Hero foreground image / portrait cutout</p>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleCutoutUpload(safeIndex, e.target.files)}
                  className="hidden"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-ink/12 bg-[#fafafa] p-3">
                  <span className="relative block size-14 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-paper">
                    <ProductThumb
                      src={previewImageSrc}
                      alt={current.title || "Hero cutout preview"}
                      sizes="56px"
                    />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-ink">
                      {!current.cutout
                        ? "Using linked product photo"
                        : current.cutout.startsWith("/placeholder/")
                          ? `Storefront portrait preset (${current.cutout.replace("/placeholder/", "")})`
                          : "Custom uploaded hero cutout"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink/50">
                      Transparent PNG or WebP cutout works best behind the oversized title.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingIndex === safeIndex}
                      onClick={() => fileRef.current?.click()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-ink/15 bg-white px-3 text-xs font-medium text-ink transition hover:border-ink disabled:opacity-60"
                    >
                      <HugeiconsIcon icon={ImageUploadIcon} size={14} strokeWidth={1.6} />
                      {uploadingIndex === safeIndex ? "Uploading..." : "Upload image"}
                    </button>
                    {current.cutout && (
                      <button
                        type="button"
                        onClick={() => updateSlide(safeIndex, { cutout: "" })}
                        className="inline-flex h-8 items-center rounded-lg border border-ink/12 bg-white px-2.5 text-xs font-medium text-ink/65 transition hover:border-red-500 hover:text-red-600"
                      >
                        Use product photo
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Live Editorial Preview */}
        <aside className="flex flex-col justify-between rounded-xl border border-ink/8 bg-white p-6">
          <div>
            <div className="flex items-center justify-between border-b border-ink/8 pb-4">
              <div>
                <h2 className="text-base font-semibold text-ink">Live stage preview</h2>
                <p className="mt-0.5 text-xs text-ink/50">Approximate composition on storefront</p>
              </div>
              <span className="font-mono text-xs text-ink/50">
                {String(safeIndex + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}
              </span>
            </div>

            {current && (
              <div className="mt-5 overflow-hidden rounded-xl border border-ink/10 bg-paper p-5">
                <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.24em] text-ink/55">
                  <span className="flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-sun-400 ring-2 ring-royal-700" />
                    {eyebrow || "Season Collection"}
                  </span>
                  <span className="text-royal-700">{String(safeIndex + 1).padStart(2, "0")}</span>
                </div>

                <div className="relative mt-4 flex h-56 items-center justify-center overflow-hidden">
                  <p
                    aria-hidden="true"
                    className="pointer-events-none select-none truncate font-hero text-5xl uppercase tracking-tight text-royal-700 sm:text-6xl"
                  >
                    {current.word || "HERO"}
                  </p>
                  {previewImageSrc && (
                    <div className="relative z-10 h-52 w-36 overflow-hidden">
                      <ProductThumb
                        src={previewImageSrc}
                        alt={current.title || "Hero preview"}
                        sizes="144px"
                        className="object-contain object-bottom"
                      />
                    </div>
                  )}
                </div>

                <div className="mt-3 border-t border-ink/10 pt-3">
                  <h3 className="font-display text-xl italic text-ink">
                    {current.title || "Slide headline"}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-ink/60">
                    {current.text || "Hero description text"}
                  </p>
                </div>

                {linkedProduct && (
                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-white p-2.5 shadow-xs ring-1 ring-ink/8">
                    <span className="relative block size-10 shrink-0 overflow-hidden rounded bg-paper">
                      <ProductThumb src={linkedProduct.image} alt={linkedProduct.name} sizes="40px" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink">{linkedProduct.name}</p>
                      <p className="text-[11px] tabular-nums text-ink/55">
                        {rupee(linkedProduct.price)}{" "}
                        <span className="line-through text-ink/35">{rupee(linkedProduct.mrp)}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-3 border-t border-ink/8 pt-4">
            {error && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving || uploadingIndex !== null}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-lg bg-ink px-5 text-xs font-medium text-white transition hover:bg-ink/85 disabled:opacity-60"
              >
                {saving ? "Saving hero..." : "Save hero section"}
              </button>
              {saved && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <HugeiconsIcon icon={CheckmarkCircle01Icon} size={15} strokeWidth={1.8} /> Saved
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

export function HeroManager() {
  const { ready, settings, products, updateSettings } = useAdmin();
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const initialEyebrow = settings.heroEyebrow || "Season ’26 Collection";
  const initialSlides =
    settings.heroSlides && settings.heroSlides.length > 0
      ? settings.heroSlides
      : HERO_DEFAULT_SLIDES;

  return (
    <div className="mx-auto max-w-360 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <p className="text-xs font-medium text-ink/45">Storefront</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Hero section
          </h1>
          <p className="mt-1 text-sm text-ink/55">
            Manage homepage hero slides, headlines, foreground portraits, and featured product links.
          </p>
        </div>
      </div>

      {!ready ? (
        <div className="h-72 animate-pulse rounded-xl bg-white" aria-label="Loading hero section settings" />
      ) : (
        <HeroEditor
          key={ready ? "hero-ready" : "hero-ssr"}
          initialEyebrow={initialEyebrow}
          initialSlides={initialSlides}
          activeProducts={activeProducts}
          onSave={updateSettings}
        />
      )}
    </div>
  );
}
