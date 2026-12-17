"use client";

import { useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, ImageUploadIcon } from "@hugeicons/core-free-icons";
import { ProductThumb } from "@/components/product-thumb";
import type { AdminCategory } from "@/lib/catalog-seed";
import { uploadProductImages } from "@/lib/read-image-file";

function previewSlug(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CategoryCreator({
  existingCategories,
  onAdd,
  onCancel,
  compact = false,
}: {
  existingCategories: AdminCategory[];
  onAdd: (category: { title: string; note?: string; image?: string }) => void | Promise<void>;
  onCancel?: () => void;
  compact?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [image, setImage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = async (files: FileList | null | undefined) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const [uploaded] = await uploadProductImages([file]);
      if (uploaded) setImage(uploaded.dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not upload category image.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleCreate = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Enter a category name.");
      return;
    }
    if (existingCategories.some((c) => c.title.toLowerCase() === cleanTitle.toLowerCase())) {
      setError(`"${cleanTitle}" already exists.`);
      return;
    }

    await onAdd({
      title: cleanTitle,
      note: note.trim() || undefined,
      image: image || undefined,
    });
    setTitle("");
    setNote("");
    setImage("");
    setError("");
  };

  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void handleCreate();
    }
  };

  const slug = previewSlug(title);

  return (
    <div className={`rounded-xl border border-ink/12 bg-white p-4 ${compact ? "bg-[#fafafa] p-3.5" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">New cloth category</p>
        {slug && <span className="font-mono text-[11px] text-ink/45">/{slug}</span>}
      </div>

      <div className={`mt-3 grid gap-3 ${compact ? "grid-cols-1" : "sm:grid-cols-2"}`}>
        <div>
          <label htmlFor="new-cat-title" className="text-[11px] font-medium text-ink/60">
            Category name
          </label>
          <input
            id="new-cat-title"
            type="text"
            placeholder="e.g. Oversized Hoodies"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setError("");
            }}
            onKeyDown={onEnter}
            className="mt-1 h-9 w-full rounded-lg border border-ink/15 bg-white px-3 text-xs text-ink outline-none placeholder:text-ink/35 focus:border-ink"
          />
        </div>

        <div>
          <label htmlFor="new-cat-note" className="text-[11px] font-medium text-ink/60">
            Fabric / style note (optional)
          </label>
          <input
            id="new-cat-note"
            type="text"
            placeholder="e.g. Brushed fleece · 380 GSM"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={onEnter}
            className="mt-1 h-9 w-full rounded-lg border border-ink/15 bg-white px-3 text-xs text-ink outline-none placeholder:text-ink/35 focus:border-ink"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={(e) => handleFile(e.target.files)}
          className="hidden"
        />
        {image ? (
          <div className="flex items-center gap-2.5 rounded-lg border border-ink/12 bg-[#fafafa] p-1.5 pr-2.5">
            <span className="relative block size-9 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-paper">
              <ProductThumb src={image} alt={title || "Category image"} sizes="36px" />
            </span>
            <span className="text-[11px] font-medium text-ink/70">Cover image ready</span>
            <button
              type="button"
              onClick={() => setImage("")}
              aria-label="Remove category image"
              className="flex size-5 items-center justify-center rounded text-ink/45 hover:text-red-600"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={2} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-ink/20 bg-[#fafafa] px-3 text-[11px] font-medium text-ink/70 transition hover:border-ink/40 hover:text-ink disabled:opacity-60"
          >
            <HugeiconsIcon icon={ImageUploadIcon} size={14} strokeWidth={1.6} />
            {uploading ? "Uploading..." : "Upload category image (optional)"}
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="h-8 rounded-md border border-ink/12 bg-white px-3 text-[11px] font-medium text-ink/65 transition hover:border-ink/30 hover:text-ink"
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          disabled={uploading}
          onClick={() => void handleCreate()}
          className="h-8 rounded-md bg-ink px-3.5 text-[11px] font-medium text-white transition hover:bg-ink/85 disabled:opacity-60"
        >
          Add category
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
