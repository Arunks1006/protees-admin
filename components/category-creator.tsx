"use client";

import { useState } from "react";
import type { AdminCategory } from "@/lib/catalog-seed";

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
  onAdd: (category: { title: string; note?: string }) => void;
  onCancel?: () => void;
  compact?: boolean;
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const handleCreate = () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Enter a category name.");
      return;
    }
    if (existingCategories.some((c) => c.title.toLowerCase() === cleanTitle.toLowerCase())) {
      setError(`"${cleanTitle}" already exists.`);
      return;
    }

    onAdd({ title: cleanTitle, note: note.trim() || undefined });
    setTitle("");
    setNote("");
    setError("");
  };

  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCreate();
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
          onClick={handleCreate}
          className="h-8 rounded-md bg-ink px-3.5 text-[11px] font-medium text-white transition hover:bg-ink/85"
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
