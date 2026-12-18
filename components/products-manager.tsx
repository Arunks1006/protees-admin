"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Cancel01Icon,
  Copy01Icon,
  Delete02Icon,
  ImageUploadIcon,
  NoteEditIcon,
  Search01Icon,
  StarIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { ProductThumb } from "@/components/product-thumb";
import { ProductBulkImportModal } from "@/components/product-bulk-import-modal";
import { ShadeCreator } from "@/components/shade-creator";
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
import { uploadProductImages, verifyImageLink } from "@/lib/read-image-file";
import {
  PRODUCT_SIZES,
  pickDefaultSpotlightProduct,
  rupee,
  type AdminCategory,
  type AdminProduct,
  type ProductSize,
  type Swatch,
} from "@/lib/catalog-seed";

const labelCls = "text-xs font-medium text-ink/65";
const inputCls =
  "mt-1.5 h-10 w-full rounded-lg border border-ink/15 bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink";

type SortKey = "featured" | "price-asc" | "price-desc" | "rating";

const FIT_OPTIONS = [
  { value: "Oversized", label: "Oversized" },
  { value: "Classic", label: "Classic" },
  { value: "Relaxed", label: "Relaxed" },
] as const;

const BADGE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "New", label: "New" },
  { value: "Bestseller", label: "Bestseller" },
  { value: "Limited", label: "Limited" },
] as const;

const FILTER_FIT_OPTIONS = [
  { value: "all", label: "All fits" },
  ...FIT_OPTIONS,
] as const;

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "featured", label: "Sort: Featured" },
  { value: "price-asc", label: "Price: Low to high" },
  { value: "price-desc", label: "Price: High to low" },
  { value: "rating", label: "Top rated" },
];

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const MAX_PRODUCT_IMAGES = 4;

function normalizeImages(product: Pick<AdminProduct, "image" | "images">): string[] {
  const list = product.images?.filter(Boolean) ?? [];
  if (list.length > 0) return list.slice(0, MAX_PRODUCT_IMAGES);
  return product.image ? [product.image] : [];
}

function normalizeProductSizes(sizes?: readonly ProductSize[]): ProductSize[] {
  if (!sizes || sizes.length === 0) return [...PRODUCT_SIZES];
  const selected = new Set(sizes);
  const canonical = PRODUCT_SIZES.filter((size) => selected.has(size));
  return canonical.length > 0 ? canonical : [...PRODUCT_SIZES];
}

function ProductForm({
  initial,
  isNew,
  categories,
  shades,
  onAddShade,
  onSave,
  onCancel,
}: {
  initial: AdminProduct;
  isNew: boolean;
  categories: AdminCategory[];
  shades: Swatch[];
  onAddShade: (shade: Swatch) => void;
  onSave: (product: AdminProduct) => Promise<void> | void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<AdminProduct>(() => {
    const initialImages = normalizeImages(initial);
    return {
      ...initial,
      image: initialImages[0] ?? "",
      images: initialImages,
      sizes: normalizeProductSizes(initial.sizes),
    };
  });
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [highlightsText, setHighlightsText] = useState(initial.highlights.join("\n"));
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imageLinkInput, setImageLinkInput] = useState("");
  const [verifyingLink, setVerifyingLink] = useState(false);
  const [imageLinkError, setImageLinkError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showShadeCreator, setShowShadeCreator] = useState(false);
  const [imageMetaByUrl, setImageMetaByUrl] = useState<Record<string, { name: string; format: string; sizeLabel: string }>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const gallery = useMemo(() => normalizeImages(form), [form]);
  const selectedSizes = useMemo(() => form.sizes ?? [...PRODUCT_SIZES], [form.sizes]);

  const handleAddImageLink = async () => {
    setImageLinkError("");
    setError("");

    if (gallery.length >= MAX_PRODUCT_IMAGES) {
      setImageLinkError(
        `Maximum ${MAX_PRODUCT_IMAGES} images allowed per product. Remove an image to add another.`,
      );
      return;
    }

    setVerifyingLink(true);
    try {
      const verifiedUrl = await verifyImageLink(imageLinkInput);
      if (gallery.includes(verifiedUrl)) {
        setImageLinkError("This image link is already added to this product.");
        return;
      }

      setForm((prev) => {
        const nextImages = [...normalizeImages(prev), verifiedUrl].slice(0, MAX_PRODUCT_IMAGES);
        return {
          ...prev,
          image: nextImages[0] ?? "",
          images: nextImages,
        };
      });
      setImageMetaByUrl((prev) => ({
        ...prev,
        [verifiedUrl]: { name: verifiedUrl, format: "LINK", sizeLabel: "Verified URL" },
      }));
      setImageLinkInput("");
    } catch (err) {
      setImageLinkError(err instanceof Error ? err.message : "Invalid image link.");
    } finally {
      setVerifyingLink(false);
    }
  };

  const handleImageFiles = async (fileList: FileList | null | undefined) => {
    const files = Array.from(fileList ?? []);
    if (files.length === 0) return;

    const remaining = MAX_PRODUCT_IMAGES - gallery.length;
    if (remaining <= 0) {
      setError(`Maximum ${MAX_PRODUCT_IMAGES} images allowed per product. Remove an image to add another.`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const accepted = files.slice(0, remaining);
    const overflowed = files.length > remaining;
    setUploading(true);
    setError("");

    try {
      const results = await uploadProductImages(accepted);
      setForm((prev) => {
        const nextImages = [...normalizeImages(prev), ...results.map((r) => r.dataUrl)].slice(0, MAX_PRODUCT_IMAGES);
        return {
          ...prev,
          image: nextImages[0] ?? "",
          images: nextImages,
        };
      });
      setImageMetaByUrl((prev) => {
        const next = { ...prev };
        for (const r of results) {
          next[r.dataUrl] = { name: r.name, format: r.format, sizeLabel: r.sizeLabel };
        }
        return next;
      });
      if (overflowed) {
        setError(`Maximum ${MAX_PRODUCT_IMAGES} images allowed — added the first ${accepted.length}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load selected image.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeImageAt = (idx: number) => {
    setForm((prev) => {
      const nextImages = normalizeImages(prev).filter((_, i) => i !== idx);
      return {
        ...prev,
        image: nextImages[0] ?? "",
        images: nextImages,
      };
    });
    setError("");
  };

  const setCoverImage = (idx: number) => {
    if (idx === 0) return;
    setForm((prev) => {
      const current = normalizeImages(prev);
      const picked = current[idx];
      if (!picked) return prev;
      const nextImages = [picked, ...current.filter((_, i) => i !== idx)];
      return {
        ...prev,
        image: nextImages[0] ?? "",
        images: nextImages,
      };
    });
  };

  const toggleSwatch = (s: Swatch) => {
    setForm((prev) => {
      const exists = prev.swatches.some((x) => x.name === s.name);
      const next = exists ? prev.swatches.filter((x) => x.name !== s.name) : [...prev.swatches, s];
      return {
        ...prev,
        swatches: next,
        colour: next.some((x) => x.name === prev.colour) ? prev.colour : (next[0]?.name ?? s.name),
      };
    });
  };

  const toggleSize = (size: ProductSize) => {
    setForm((prev) => {
      const current = prev.sizes ?? [...PRODUCT_SIZES];
      const nextSet = new Set(current);
      if (nextSet.has(size)) nextSet.delete(size);
      else nextSet.add(size);
      return {
        ...prev,
        sizes: PRODUCT_SIZES.filter((item) => nextSet.has(item)),
      };
    });
    setError("");
  };

  const applySizePreset = (preset: readonly ProductSize[]) => {
    setForm((prev) => ({
      ...prev,
      sizes: PRODUCT_SIZES.filter((item) => preset.includes(item)),
    }));
    setError("");
  };

  const discountPct = form.mrp > 0 ? Math.max(0, Math.round((1 - form.price / form.mrp) * 100)) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalSlug = slugify(form.slug || form.name);
    if (!form.name.trim() || !finalSlug) {
      setError("Please enter a valid product name and URL slug.");
      return;
    }
    if (form.price <= 0 || form.mrp < form.price) {
      setError("Price must be positive and MRP must be greater than or equal to selling price.");
      return;
    }
    if (!form.swatches.length) {
      setError("Select at least one fabric shade swatch.");
      return;
    }
    if (!selectedSizes.length) {
      setError("Select at least one available size.");
      return;
    }
    if (!gallery.length) {
      setError("Please upload at least one product image or add an image link.");
      return;
    }
    setError("");
    const highlights = highlightsText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    setSaving(true);
    try {
      await onSave({
        ...form,
        image: gallery[0],
        images: gallery,
        sizes: normalizeProductSizes(selectedSizes),
        name: form.name.trim(),
        slug: finalSlug,
        description: form.description.trim(),
        fabric: form.fabric.trim(),
        highlights: highlights.length ? highlights : ["Combed cotton construction"],
        label: form.label?.trim() || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="prod-name" className={labelCls}>
              Product name
            </label>
            <input
              id="prod-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                const name = e.target.value;
                setForm((prev) => ({
                  ...prev,
                  name,
                  slug: slugTouched ? prev.slug : slugify(name),
                }));
              }}
              placeholder="e.g. Classic Pique Cotton Polo"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="prod-slug" className={labelCls}>
              URL slug
            </label>
            <input
              id="prod-slug"
              type="text"
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true);
                setForm((prev) => ({ ...prev, slug: e.target.value }));
              }}
              placeholder="classic-pique-cotton-polo"
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="prod-category" className={labelCls}>
              Category
            </label>
            <Select
              items={categories.map((c) => ({ value: c.title, label: c.title }))}
              value={form.category}
              onValueChange={(value) => {
                if (value) setForm((prev) => ({ ...prev, category: value }));
              }}
            >
              <SelectTrigger id="prod-category" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Category</SelectLabel>
                  {categories.map((c) => (
                    <SelectItem key={c.handle} value={c.title}>
                      {c.title}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="prod-fit" className={labelCls}>
              Fit
            </label>
            <Select
              items={FIT_OPTIONS}
              value={form.fit}
              onValueChange={(value) => {
                if (value) setForm((prev) => ({ ...prev, fit: value as AdminProduct["fit"] }));
              }}
            >
              <SelectTrigger id="prod-fit" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Fit</SelectLabel>
                  {FIT_OPTIONS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="prod-price" className={labelCls}>
              Selling price (₹)
            </label>
            <input
              id="prod-price"
              type="number"
              min={1}
              value={form.price}
              onChange={(e) => setForm((prev) => ({ ...prev, price: Number(e.target.value) || 0 }))}
              className={inputCls}
            />
          </div>

          <div>
            <label htmlFor="prod-mrp" className={labelCls}>
              MRP (₹) {discountPct > 0 && <span className="text-ink/45">· {discountPct}% off</span>}
            </label>
            <input
              id="prod-mrp"
              type="number"
              min={1}
              value={form.mrp}
              onChange={(e) => setForm((prev) => ({ ...prev, mrp: Number(e.target.value) || 0 }))}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prod-badge" className={labelCls}>
              Badge
            </label>
            <Select
              items={BADGE_OPTIONS}
              value={form.label ?? "none"}
              onValueChange={(value) => {
                setForm((prev) => ({ ...prev, label: !value || value === "none" ? undefined : value }));
              }}
            >
              <SelectTrigger id="prod-badge" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Badge</SelectLabel>
                  {BADGE_OPTIONS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="prod-colour" className={labelCls}>
              Primary colour
            </label>
            <Select
              items={shades.map((s) => ({ value: s.name, label: s.name }))}
              value={form.colour}
              onValueChange={(value) => {
                if (!value) return;
                setForm((prev) => {
                  const picked = shades.find((s) => s.name === value);
                  const hasPicked = prev.swatches.some((x) => x.name === value);
                  return {
                    ...prev,
                    colour: value,
                    swatches: !hasPicked && picked ? [picked, ...prev.swatches] : prev.swatches,
                  };
                });
              }}
            >
              <SelectTrigger id="prod-colour" className="mt-1.5 w-full">
                <span
                  className="size-3.5 shrink-0 rounded-full ring-1 ring-ink/15"
                  style={{ background: shades.find((s) => s.name === form.colour)?.hex ?? "#191920" }}
                />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel>Primary colour</SelectLabel>
                  {shades.map((s) => (
                    <SelectItem key={s.name} value={s.name}>
                      <span className="size-3.5 shrink-0 rounded-full ring-1 ring-ink/15" style={{ background: s.hex }} />
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className={labelCls}>Fabric shades</p>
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
              onAdd={(newShade) => {
                onAddShade(newShade);
                setForm((prev) => ({
                  ...prev,
                  swatches: prev.swatches.some((x) => x.name === newShade.name)
                    ? prev.swatches
                    : [...prev.swatches, newShade],
                  colour: prev.colour || newShade.name,
                }));
                setShowShadeCreator(false);
              }}
              onCancel={() => setShowShadeCreator(false)}
            />
          )}

          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {shades.map((s) => {
              const on = form.swatches.some((x) => x.name === s.name);
              const isPrimary = on && form.colour === s.name;
              return (
                <button
                  key={s.name}
                  type="button"
                  onClick={() => toggleSwatch(s)}
                  aria-pressed={on}
                  className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                    on ? "border-ink bg-paper font-semibold text-ink" : "border-ink/12 text-ink/65 hover:border-ink/35"
                  }`}
                >
                  <span
                    className="flex size-4 shrink-0 items-center justify-center rounded-full ring-1 ring-ink/15"
                    style={{ background: s.hex }}
                  >
                    {on && <HugeiconsIcon icon={Tick02Icon} size={10} strokeWidth={2.5} className="text-white mix-blend-difference" />}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{s.name}</span>
                  {isPrimary && (
                    <span className="shrink-0 rounded bg-ink/8 px-1.5 py-0.5 text-[9px] font-medium text-ink/65">
                      Primary
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[11px] text-ink/45">
            Click to select shades for this product · Manage or remove global shades in{" "}
            <Link href="/settings#fabric-shades" className="font-medium text-ink/70 underline underline-offset-2 hover:text-ink">
              Settings
            </Link>
            .
          </p>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={labelCls}>Available sizes</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => applySizePreset(["S", "M", "L"])}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                  selectedSizes.length === 3 &&
                  selectedSizes[0] === "S" &&
                  selectedSizes[1] === "M" &&
                  selectedSizes[2] === "L"
                    ? "border-ink bg-ink text-white"
                    : "border-ink/15 text-ink/65 hover:border-ink/35 hover:text-ink"
                }`}
              >
                Up to L
              </button>
              <button
                type="button"
                onClick={() => applySizePreset(PRODUCT_SIZES)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                  selectedSizes.length === PRODUCT_SIZES.length
                    ? "border-ink bg-ink text-white"
                    : "border-ink/15 text-ink/65 hover:border-ink/35 hover:text-ink"
                }`}
              >
                All (S–3XL)
              </button>
            </div>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {PRODUCT_SIZES.map((size) => {
              const on = selectedSizes.includes(size);
              return (
                <button
                  key={size}
                  type="button"
                  onClick={() => toggleSize(size)}
                  aria-pressed={on}
                  className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-xs transition ${
                    on
                      ? "border-ink bg-paper font-semibold text-ink"
                      : "border-ink/12 text-ink/55 hover:border-ink/35 hover:text-ink"
                  }`}
                >
                  {on && <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.5} className="text-ink" />}
                  <span>{size}</span>
                </button>
              );
            })}
          </div>
          {selectedSizes.length === 0 ? (
            <p className="mt-1.5 text-[11px] font-medium text-red-600">Select at least one available size.</p>
          ) : (
            <p className="mt-1.5 text-[11px] text-ink/45">
              Customers will only see: {selectedSizes.join(", ")}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="prod-image" className={labelCls}>
              Product images
            </label>
            <span className="text-[11px] font-medium tabular-nums text-ink/45">
              {gallery.length} / {MAX_PRODUCT_IMAGES}
            </span>
          </div>
          <input
            ref={fileInputRef}
            id="prod-image"
            type="file"
            multiple
            accept="image/*,.heic,.heif,.avif,.webp,.svg,.bmp,.tif,.tiff,.ico,.jfif"
            onChange={(e) => void handleImageFiles(e.target.files)}
            className="sr-only"
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void handleImageFiles(e.dataTransfer.files);
            }}
            className={`mt-1.5 rounded-xl border transition ${
              dragging
                ? "border-ink bg-paper"
                : gallery.length > 0
                  ? "border-ink/12 bg-[#fafafa] p-3"
                  : "border-dashed border-ink/20 bg-[#fafafa] hover:border-ink/40"
            }`}
          >
            {gallery.length > 0 ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {gallery.map((imgSrc, idx) => {
                    const meta = imageMetaByUrl[imgSrc];
                    return (
                      <div
                        key={`${idx}-${imgSrc.slice(0, 32)}`}
                        className="group relative overflow-hidden rounded-lg border border-ink/12 bg-white"
                      >
                        <div className="relative aspect-3/4 w-full bg-paper">
                          <ProductThumb
                            src={imgSrc}
                            alt={`${form.name || "Product"} view ${idx + 1}`}
                            sizes="120px"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => removeImageAt(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-md bg-white/95 text-ink/65 shadow-xs ring-1 ring-ink/10 transition hover:text-red-600"
                        >
                          <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
                        </button>

                        {idx === 0 ? (
                          <span className="absolute top-1.5 left-1.5 rounded bg-ink px-1.5 py-0.5 text-[10px] font-medium text-white">
                            Cover
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCoverImage(idx)}
                            className="absolute top-1.5 left-1.5 rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-medium text-ink/75 opacity-0 shadow-xs ring-1 ring-ink/10 transition group-hover:opacity-100 hover:text-ink"
                          >
                            Set cover
                          </button>
                        )}

                        {meta && (
                          <p className="truncate border-t border-ink/8 px-2 py-1 text-[10px] text-ink/50" title={meta.name}>
                            {meta.format} · {meta.sizeLabel}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {gallery.length < MAX_PRODUCT_IMAGES && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex aspect-3/4 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink/20 bg-white px-2 text-center transition hover:border-ink/45"
                    >
                      <HugeiconsIcon icon={Add01Icon} size={18} strokeWidth={1.7} className="text-ink/65" />
                      <span className="text-[11px] font-medium text-ink/70">
                        {uploading ? "Reading..." : "Add image"}
                      </span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-ink/45">
                  Up to {MAX_PRODUCT_IMAGES} images · Drag &amp; drop more or click any thumbnail&apos;s Set cover
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center justify-center gap-2 px-4 py-7 text-center"
              >
                <span className="flex size-10 items-center justify-center rounded-lg border border-ink/10 bg-white text-ink/70">
                  <HugeiconsIcon icon={ImageUploadIcon} size={18} strokeWidth={1.6} />
                </span>
                <div>
                  <p className="text-xs font-medium text-ink">
                    {uploading ? "Reading images..." : "Click to upload or drag & drop (up to 4 images)"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink/45">
                    Supports PNG, JPG, WebP, AVIF, SVG, GIF, HEIC, BMP &amp; any image format
                  </p>
                </div>
              </button>
            )}
          </div>

          <div className="mt-2.5">
            <label htmlFor="prod-image-link" className="text-[11px] font-medium text-ink/55">
              Or add image by URL
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                id="prod-image-link"
                type="url"
                value={imageLinkInput}
                onChange={(e) => {
                  setImageLinkInput(e.target.value);
                  if (imageLinkError) setImageLinkError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleAddImageLink();
                  }
                }}
                disabled={verifyingLink || gallery.length >= MAX_PRODUCT_IMAGES}
                placeholder="https://example.com/product-photo.jpg"
                className="h-9 flex-1 rounded-lg border border-ink/15 bg-white px-3 text-xs text-ink outline-none transition placeholder:text-ink/35 focus:border-ink disabled:cursor-not-allowed disabled:bg-paper/60"
              />
              <button
                type="button"
                onClick={() => void handleAddImageLink()}
                disabled={verifyingLink || !imageLinkInput.trim() || gallery.length >= MAX_PRODUCT_IMAGES}
                className="h-9 shrink-0 rounded-lg border border-ink/20 bg-white px-3.5 text-xs font-medium text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-50"
              >
                {verifyingLink ? "Verifying..." : "Add link"}
              </button>
            </div>
            {imageLinkError && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
                {imageLinkError}
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="prod-desc" className={labelCls}>
            Description
          </label>
          <textarea
            id="prod-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
            className="mt-1.5 w-full resize-none rounded-lg border border-ink/15 bg-white p-3.5 text-sm text-ink outline-none focus:border-ink"
          />
        </div>

        <div>
          <label htmlFor="prod-fabric" className={labelCls}>
            Fabric &amp; care
          </label>
          <input
            id="prod-fabric"
            type="text"
            value={form.fabric}
            onChange={(e) => setForm((prev) => ({ ...prev, fabric: e.target.value }))}
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="prod-highlights" className={labelCls}>
            Highlights (one per line)
          </label>
          <textarea
            id="prod-highlights"
            rows={3}
            value={highlightsText}
            onChange={(e) => setHighlightsText(e.target.value)}
            className="mt-1.5 w-full resize-none rounded-lg border border-ink/15 bg-white p-3.5 text-sm text-ink outline-none focus:border-ink"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-ink/10 bg-paper/40 p-3.5 text-sm">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
            className="size-4 accent-ink"
          />
          <span className="font-medium text-ink">Visible on storefront</span>
        </label>

        {error && (
          <p role="alert" className="text-xs font-medium text-red-600">
            {error}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-ink/8 bg-white px-6 py-4">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded-lg border border-ink/15 px-4 text-xs font-medium text-ink/70 transition hover:border-ink/35 hover:text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || uploading || verifyingLink}
          className="h-10 rounded-lg bg-ink px-5 text-xs font-medium text-white transition hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? (isNew ? "Adding..." : "Saving...") : isNew ? "Add product" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

export function ProductsManager() {
  const {
    ready,
    products,
    categories,
    shades,
    settings,
    addProduct,
    bulkAddProducts,
    updateProduct,
    deleteProduct,
    duplicateProduct,
    toggleProductActive,
    addShade,
    updateSettings,
  } = useAdmin();

  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [fitFilter, setFitFilter] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("featured");
  const [savingSpotlight, setSavingSpotlight] = useState(false);
  const [spotlightError, setSpotlightError] = useState("");
  const [drawer, setDrawer] = useState<{ mode: "closed" } | { mode: "new" } | { mode: "edit"; slug: string }>({
    mode: "closed",
  });
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [pendingDeleteProduct, setPendingDeleteProduct] = useState<AdminProduct | null>(null);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    if (!pendingDeleteProduct) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deletingProduct) {
        setPendingDeleteProduct(null);
        setDeleteError("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingDeleteProduct, deletingProduct]);

  const confirmDeleteProduct = async () => {
    if (!pendingDeleteProduct || deletingProduct) return;
    setDeletingProduct(true);
    setDeleteError("");
    try {
      await deleteProduct(pendingDeleteProduct.slug);
      setPendingDeleteProduct(null);
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : "Could not delete product.");
    } finally {
      setDeletingProduct(false);
    }
  };

  useEffect(() => {
    if (drawer.mode === "closed") return;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer({ mode: "closed" });
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer.mode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (fitFilter !== "all" && p.fit !== fitFilter) return false;
      if (!q) return true;
      const hay = `${p.name} ${p.slug} ${p.category} ${p.colour} ${p.fit} ${p.fabric}`.toLowerCase();
      return hay.includes(q);
    });
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    else if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating);
    return sorted;
  }, [products, categoryFilter, fitFilter, query, sort]);

  const blankProduct: AdminProduct = {
    slug: "",
    name: "",
    category: categories[0]?.title ?? "Premium Cotton Polo Tshirts",
    colour: "Black",
    price: 1199,
    mrp: 1599,
    image: "",
    images: [],
    swatches: shades.length >= 8 ? [shades[5], shades[7]] : shades.slice(0, 2),
    sizes: [...PRODUCT_SIZES],
    rating: 4.8,
    reviews: 0,
    label: "New",
    description: "",
    highlights: ["Combed cotton construction", "Pre-shrunk & colour-locked"],
    fabric: "100% combed cotton.",
    fit: "Classic",
    active: true,
  };

  const editingProduct = drawer.mode === "edit" ? products.find((p) => p.slug === drawer.slug) : undefined;
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const spotlightOptions = useMemo(
    () => [
      { value: "auto", label: "Automatic (oldest active product)" },
      ...activeProducts.map((p) => ({ value: p.slug, label: p.name })),
    ],
    [activeProducts],
  );
  const currentSpotlightSlug = settings.productOfTheWeekSlug ?? "";
  const spotlightProduct =
    (currentSpotlightSlug ? activeProducts.find((p) => p.slug === currentSpotlightSlug) : undefined) ??
    pickDefaultSpotlightProduct(activeProducts);

  const handleAssignSpotlight = async (nextSlug: string) => {
    setSavingSpotlight(true);
    setSpotlightError("");
    try {
      await updateSettings({ productOfTheWeekSlug: nextSlug });
    } catch (err) {
      setSpotlightError(err instanceof Error ? err.message : "Could not update Product of the week.");
    } finally {
      setSavingSpotlight(false);
    }
  };

  return (
    <div className="mx-auto max-w-360 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <p className="text-xs font-medium text-ink/45">Product</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-ink/55">
            Create, edit, duplicate, or toggle visibility across all {products.length} products.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBulkImportOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-ink/15 bg-white px-4 text-xs font-medium text-ink transition hover:border-ink"
          >
            <HugeiconsIcon icon={ImageUploadIcon} size={15} strokeWidth={1.8} /> Import CSV
          </button>
          <button
            type="button"
            onClick={() => setDrawer({ mode: "new" })}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85"
          >
            <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={1.8} /> Add product
          </button>
        </div>
      </div>

      {/* Product of the week selector */}
      {ready && activeProducts.length > 0 && (
        <section className="flex flex-col gap-3 rounded-xl border border-ink/8 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5 min-w-0">
            {spotlightProduct && (
              <div className="relative aspect-3/4 w-11 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-paper">
                <ProductThumb src={spotlightProduct.image} alt={spotlightProduct.name} sizes="44px" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <HugeiconsIcon icon={StarIcon} size={13} strokeWidth={1.8} className="shrink-0 text-amber-500" />
                <p className="text-xs font-semibold text-ink">Product of the week</p>
                <span className="rounded bg-[#fafafa] px-1.5 py-0.5 text-[10px] font-medium text-ink/55 ring-1 ring-ink/10">
                  {currentSpotlightSlug ? "Assigned" : "Auto"}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-ink/55">
                {spotlightProduct
                  ? `Showing "${spotlightProduct.name}" in the storefront spotlight.`
                  : "Select an active product to feature on the homepage."}
              </p>
              {spotlightError && (
                <p role="alert" className="mt-1 text-[11px] font-medium text-red-600">
                  {spotlightError}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:shrink-0">
            <Select
              items={spotlightOptions}
              value={currentSpotlightSlug || "auto"}
              disabled={savingSpotlight}
              onValueChange={(value) => {
                if (value === null) return;
                void handleAssignSpotlight(value === "auto" ? "" : value);
              }}
            >
              <SelectTrigger aria-label="Assign product of the week" size="sm" className="h-9 w-full min-w-56 sm:w-64 text-xs font-medium">
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  <SelectLabel>Storefront spotlight</SelectLabel>
                  {spotlightOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </section>
      )}

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Filter by category">
        <button
          type="button"
          role="tab"
          aria-selected={categoryFilter === "all"}
          onClick={() => setCategoryFilter("all")}
          className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
            categoryFilter === "all" ? "border-ink bg-ink text-white" : "border-ink/10 bg-white text-ink/65 hover:border-ink/30 hover:text-ink"
          }`}
        >
          All ({products.length})
        </button>
        {categories.map((c) => {
          const count = products.filter((p) => p.category === c.title).length;
          const on = categoryFilter === c.title;
          return (
            <button
              key={c.handle}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setCategoryFilter(c.title)}
              className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                on ? "border-ink bg-ink text-white" : "border-ink/10 bg-white text-ink/65 hover:border-ink/30 hover:text-ink"
              }`}
            >
              {c.title} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-ink/8 bg-white p-3.5 sm:flex-row sm:items-center">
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
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by product name, slug, colour, or fabric…"
            aria-label="Search products"
            className="h-9 w-full rounded-lg border border-ink/12 bg-[#fafafa] pl-9 pr-4 text-sm text-ink outline-none focus:border-ink [&::-webkit-search-cancel-button]:hidden"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={FILTER_FIT_OPTIONS}
            value={fitFilter}
            onValueChange={(value) => {
              if (value) setFitFilter(value);
            }}
          >
            <SelectTrigger aria-label="Filter by fit" size="sm" className="h-9 min-w-28 px-3 text-xs font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Fit</SelectLabel>
                {FILTER_FIT_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select
            items={SORT_OPTIONS}
            value={sort}
            onValueChange={(value) => {
              if (value) setSort(value as SortKey);
            }}
          >
            <SelectTrigger aria-label="Sort products" size="sm" className="h-9 min-w-40 px-3 text-xs font-medium">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              <SelectGroup>
                <SelectLabel>Sort by</SelectLabel>
                {SORT_OPTIONS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Product list */}
      {!ready ? (
        <div className="h-72 animate-pulse rounded-xl bg-white" aria-label="Loading products" />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-ink/8 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-ink">No matching products</p>
          <p className="mt-1.5 text-sm text-ink/55">Try adjusting your search or category filter, or add a new product.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategoryFilter("all");
              setFitFilter("all");
            }}
            className="mt-5 h-9 rounded-lg border border-ink/15 px-4 text-xs font-medium text-ink/75 hover:border-ink"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border border-ink/8 bg-white md:block">
            <table className="w-full min-w-184 text-left text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-[#fafafa] text-xs font-medium text-ink/50">
                  <th className="px-5 py-3.5 font-medium">Product</th>
                  <th className="px-4 py-3.5 font-medium">Category &amp; Fit</th>
                  <th className="px-4 py-3.5 font-medium">Shades</th>
                  <th className="px-4 py-3.5 font-medium">Pricing</th>
                  <th className="px-4 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {filtered.map((p) => {
                  const off = p.mrp > 0 ? Math.round((1 - p.price / p.mrp) * 100) : 0;
                  const isSpotlight = currentSpotlightSlug === p.slug;
                  return (
                    <tr key={p.slug} className="transition hover:bg-[#fafafa]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <div className="relative aspect-3/4 w-11 shrink-0 overflow-hidden rounded-md bg-paper">
                            <ProductThumb src={p.image} alt={p.name} sizes="44px" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-medium text-ink">{p.name}</p>
                              {isSpotlight && (
                                <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                                  Product of the week
                                </span>
                              )}
                              {p.label && (
                                <span className="rounded bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink/65">
                                  {p.label}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-ink/40">/{p.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-xs font-medium text-ink">{p.category}</p>
                        <p className="mt-0.5 text-xs text-ink/45">{p.fit} fit</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-1.5">
                          {p.swatches.map((s) => (
                            <span
                              key={s.name}
                              title={s.name}
                              className="size-3.5 rounded-full ring-1 ring-ink/15"
                              style={{ background: s.hex }}
                            />
                          ))}
                        </div>
                        <p className="mt-1 text-[11px] text-ink/45">{p.colour}</p>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums">
                        <p className="text-sm font-semibold text-ink">{rupee(p.price)}</p>
                        <p className="mt-0.5 text-xs text-ink/45">
                          <span className="line-through">{rupee(p.mrp)}</span>
                          {off > 0 && <span className="ml-1.5 text-ink/60">-{off}%</span>}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => toggleProductActive(p.slug)}
                          className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                            p.active
                              ? "border-ink/12 bg-white text-ink hover:border-ink/30"
                              : "border-ink/10 bg-paper text-ink/45 hover:text-ink"
                          }`}
                        >
                          <span className={`size-1.5 rounded-full ${p.active ? "bg-emerald-600" : "bg-ink/30"}`} />
                          {p.active ? "Active" : "Draft"}
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <ActionTooltip
                            label={
                              !p.active
                                ? "Activate product first to spotlight"
                                : isSpotlight
                                  ? "Remove from Product of the week"
                                  : "Set as Product of the week"
                            }
                          >
                            <button
                              type="button"
                              disabled={!p.active || savingSpotlight}
                              onClick={() => void handleAssignSpotlight(isSpotlight ? "" : p.slug)}
                              aria-label={isSpotlight ? `Unset ${p.name} as product of the week` : `Set ${p.name} as product of the week`}
                              aria-pressed={isSpotlight}
                              className={`flex size-8 items-center justify-center rounded-md border transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                isSpotlight
                                  ? "border-amber-300 bg-amber-50 text-amber-600 hover:bg-amber-100"
                                  : "border-ink/12 text-ink/55 hover:border-ink/35 hover:text-ink"
                              }`}
                            >
                              <HugeiconsIcon
                                icon={StarIcon}
                                size={15}
                                strokeWidth={1.6}
                                className={isSpotlight ? "fill-amber-400 text-amber-600" : undefined}
                              />
                            </button>
                          </ActionTooltip>
                          <ActionTooltip label="Edit product">
                            <button
                              type="button"
                              onClick={() => setDrawer({ mode: "edit", slug: p.slug })}
                              aria-label={`Edit ${p.name}`}
                              className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/65 transition hover:border-ink/35 hover:text-ink"
                            >
                              <HugeiconsIcon icon={NoteEditIcon} size={15} strokeWidth={1.6} />
                            </button>
                          </ActionTooltip>
                          <ActionTooltip label="Duplicate product">
                            <button
                              type="button"
                              onClick={() => duplicateProduct(p.slug)}
                              aria-label={`Duplicate ${p.name}`}
                              className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/65 transition hover:border-ink/35 hover:text-ink"
                            >
                              <HugeiconsIcon icon={Copy01Icon} size={15} strokeWidth={1.6} />
                            </button>
                          </ActionTooltip>
                          <ActionTooltip label="Delete product">
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError("");
                                setPendingDeleteProduct(p);
                              }}
                              aria-label={`Delete ${p.name}`}
                              className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/45 transition hover:border-red-600 hover:text-red-600"
                            >
                              <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.6} />
                            </button>
                          </ActionTooltip>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile card list */}
          <ul className="space-y-3 md:hidden">
            {filtered.map((p) => {
              const isSpotlight = currentSpotlightSlug === p.slug;
              return (
              <li key={p.slug} className="rounded-xl border border-ink/8 bg-white p-4">
                <div className="flex gap-3.5">
                  <div className="relative aspect-3/4 w-16 shrink-0 overflow-hidden rounded-md bg-paper">
                    <ProductThumb src={p.image} alt={p.name} sizes="64px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-ink">{p.name}</p>
                        {isSpotlight && (
                          <span className="mt-1 inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                            Product of the week
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleProductActive(p.slug)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-ink/12 px-2 py-0.5 text-[11px] font-medium text-ink/75"
                      >
                        <span className={`size-1.5 rounded-full ${p.active ? "bg-emerald-600" : "bg-ink/30"}`} />
                        {p.active ? "Active" : "Draft"}
                      </button>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-ink/50">
                      {p.category} · {p.fit}
                    </p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {rupee(p.price)}{" "}
                        <span className="ml-1 text-xs font-normal text-ink/40 line-through">{rupee(p.mrp)}</span>
                      </p>
                      <div className="flex gap-1">
                        {p.swatches.map((s) => (
                          <span key={s.name} className="size-3 rounded-full ring-1 ring-ink/15" style={{ background: s.hex }} />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 border-t border-ink/8 pt-3">
                  <button
                    type="button"
                    disabled={!p.active || savingSpotlight}
                    onClick={() => void handleAssignSpotlight(isSpotlight ? "" : p.slug)}
                    className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
                      isSpotlight
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-ink/12 text-ink/70"
                    }`}
                  >
                    <HugeiconsIcon
                      icon={StarIcon}
                      size={14}
                      strokeWidth={1.6}
                      className={isSpotlight ? "fill-amber-400 text-amber-600" : undefined}
                    />
                    {isSpotlight ? "Featured" : "Spotlight"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawer({ mode: "edit", slug: p.slug })}
                    className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-ink/12 text-xs font-medium text-ink/75"
                  >
                    <HugeiconsIcon icon={NoteEditIcon} size={14} strokeWidth={1.6} /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateProduct(p.slug)}
                    className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-ink/12 px-3 text-xs font-medium text-ink/70"
                  >
                    <HugeiconsIcon icon={Copy01Icon} size={14} strokeWidth={1.6} /> Copy
                  </button>
                  <ActionTooltip label="Delete product">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setPendingDeleteProduct(p);
                      }}
                      aria-label={`Delete ${p.name}`}
                      className="flex size-9 items-center justify-center rounded-lg border border-ink/12 text-ink/50 hover:text-red-600"
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.6} />
                    </button>
                  </ActionTooltip>
                </div>
              </li>
              );
            })}
          </ul>
        </>
      )}

      {/* Create / Edit slide-over drawer */}
      <div className={`fixed inset-0 z-50 ${drawer.mode === "closed" ? "pointer-events-none" : ""}`} aria-hidden={drawer.mode === "closed"}>
        <div
          onClick={() => setDrawer({ mode: "closed" })}
          className={`absolute inset-0 bg-ink/30 backdrop-blur-xs transition-opacity duration-300 ${
            drawer.mode === "closed" ? "opacity-0" : "opacity-100"
          }`}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label={drawer.mode === "new" ? "Add product" : "Edit product"}
          inert={drawer.mode === "closed"}
          className={`absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] ${
            drawer.mode === "closed" ? "translate-x-full" : "translate-x-0"
          }`}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-ink/8 px-6 py-4">
            <div>
              <p className="text-xs text-ink/45">{drawer.mode === "new" ? "New catalog item" : "Editing product"}</p>
              <h2 className="mt-0.5 text-lg font-semibold text-ink">
                {drawer.mode === "new" ? "Add product" : (editingProduct?.name ?? "Product")}
              </h2>
            </div>
            <ActionTooltip label="Close" side="left">
              <button
                type="button"
                onClick={() => setDrawer({ mode: "closed" })}
                aria-label="Close drawer"
                className="-mr-2 flex size-9 items-center justify-center rounded-md text-ink/60 hover:bg-paper hover:text-ink"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={19} strokeWidth={1.6} />
              </button>
            </ActionTooltip>
          </div>

          {drawer.mode === "new" && (
            <ProductForm
              key="new"
              initial={blankProduct}
              isNew
              categories={categories}
              shades={shades}
              onAddShade={addShade}
              onSave={async (product) => {
                await addProduct(product);
                setDrawer({ mode: "closed" });
              }}
              onCancel={() => setDrawer({ mode: "closed" })}
            />
          )}

          {drawer.mode === "edit" && editingProduct && (
            <ProductForm
              key={editingProduct.slug}
              initial={editingProduct}
              isNew={false}
              categories={categories}
              shades={shades}
              onAddShade={addShade}
              onSave={async (next) => {
                await updateProduct(editingProduct.slug, next);
                setDrawer({ mode: "closed" });
              }}
              onCancel={() => setDrawer({ mode: "closed" })}
            />
          )}
        </div>
      </div>

      {bulkImportOpen && (
        <ProductBulkImportModal
          open
          onClose={() => setBulkImportOpen(false)}
          products={products}
          categories={categories}
          shades={shades}
          onBulkImport={bulkAddProducts}
        />
      )}

      {pendingDeleteProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-product-title"
          onClick={() => {
            if (!deletingProduct) {
              setPendingDeleteProduct(null);
              setDeleteError("");
            }
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-ink/10 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="relative aspect-3/4 w-10 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-paper">
                <ProductThumb
                  src={pendingDeleteProduct.image}
                  alt={pendingDeleteProduct.name}
                  sizes="40px"
                />
              </div>
              <div className="min-w-0">
                <h2 id="delete-product-title" className="truncate text-base font-semibold text-ink">
                  Delete &ldquo;{pendingDeleteProduct.name}&rdquo;?
                </h2>
                <p className="truncate font-mono text-[11px] text-ink/45">
                  /{pendingDeleteProduct.slug}
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              This will permanently remove the product and its unused uploaded images from your store catalog.
              {settings.productOfTheWeekSlug === pendingDeleteProduct.slug
                ? " It will also clear the current Product of the week assignment."
                : ""}
            </p>

            {deleteError && (
              <p role="alert" className="mt-3 text-xs font-medium text-red-600">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingProduct}
                onClick={() => {
                  setPendingDeleteProduct(null);
                  setDeleteError("");
                }}
                className="h-9 rounded-lg border border-ink/15 px-4 text-xs font-medium text-ink/70 transition hover:border-ink/35 hover:text-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingProduct}
                onClick={() => void confirmDeleteProduct()}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deletingProduct ? "Deleting..." : "Delete product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
