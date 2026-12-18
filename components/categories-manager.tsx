"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowUpRight01Icon,
  Cancel01Icon,
  Delete02Icon,
  ImageUploadIcon,
  NoteEditIcon,
  Search01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { CategoryCreator } from "@/components/category-creator";
import { ProductThumb } from "@/components/product-thumb";
import { ActionTooltip } from "@/components/ui/tooltip";
import { useAdmin } from "@/lib/admin-store";
import type { AdminCategory } from "@/lib/catalog-seed";
import { uploadProductImages } from "@/lib/read-image-file";

export function CategoriesManager() {
  const { ready, categories, products, addCategory, updateCategory, deleteCategory } = useAdmin();

  const [query, setQuery] = useState("");
  const [showCreator, setShowCreator] = useState(false);
  const [editingHandle, setEditingHandle] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editImage, setEditImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [bannerError, setBannerError] = useState("");
  const [pendingDeleteCategory, setPendingDeleteCategory] = useState<{
    category: AdminCategory;
    productCount: number;
    previewImage?: string;
  } | null>(null);
  const [deletingCategory, setDeletingCategory] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const editFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!pendingDeleteCategory) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deletingCategory) {
        setPendingDeleteCategory(null);
        setDeleteError("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pendingDeleteCategory, deletingCategory]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => `${c.title} ${c.handle} ${c.note}`.toLowerCase().includes(q));
  }, [categories, query]);

  const startEdit = (cat: AdminCategory) => {
    setEditingHandle(cat.handle);
    setEditTitle(cat.title);
    setEditNote(cat.note);
    setEditImage(cat.image ?? "");
    setBannerError("");
  };

  const handleEditImageFile = async (files: FileList | null | undefined) => {
    const file = files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setBannerError("");
    try {
      const [uploaded] = await uploadProductImages([file]);
      if (uploaded) setEditImage(uploaded.dataUrl);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Could not upload category image.");
    } finally {
      setUploadingImage(false);
      if (editFileRef.current) editFileRef.current.value = "";
    }
  };

  const saveEdit = async (handle: string) => {
    const res = await updateCategory(handle, {
      title: editTitle,
      note: editNote,
      image: editImage,
    });
    if (!res.ok) {
      setBannerError(res.error ?? "Could not update category.");
      return;
    }
    setEditingHandle(null);
    setBannerError("");
  };

  const confirmDeleteCategory = async () => {
    if (!pendingDeleteCategory || deletingCategory) return;
    setDeletingCategory(true);
    setDeleteError("");
    const targetHandle = pendingDeleteCategory.category.handle;
    try {
      const res = await deleteCategory(targetHandle);
      if (!res.ok) {
        setDeleteError(res.error ?? "Could not delete category.");
        return;
      }
      if (editingHandle === targetHandle) setEditingHandle(null);
      setBannerError("");
      setPendingDeleteCategory(null);
    } finally {
      setDeletingCategory(false);
    }
  };

  return (
    <div className="mx-auto max-w-360 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/8 pb-6">
        <div>
          <p className="text-xs font-medium text-ink/45">Product</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Categories</h1>
          <p className="mt-1 text-sm text-ink/55">
            Create, rename, and organize all {categories.length} storefront cloth categories.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowCreator((v) => !v);
            setBannerError("");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-xs font-medium text-white transition hover:bg-ink/85"
        >
          <HugeiconsIcon icon={showCreator ? Cancel01Icon : Add01Icon} size={15} strokeWidth={1.8} />
          {showCreator ? "Close" : "Add category"}
        </button>
      </div>

      {showCreator && (
        <CategoryCreator
          existingCategories={categories}
          onAdd={(input) => {
            addCategory(input);
            setShowCreator(false);
            setBannerError("");
          }}
          onCancel={() => setShowCreator(false)}
        />
      )}

      {/* Search toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-ink/8 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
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
            placeholder="Search categories by name, handle, or fabric note…"
            aria-label="Search categories"
            className="h-9 w-full rounded-lg border border-ink/12 bg-[#fafafa] pl-9 pr-4 text-sm text-ink outline-none focus:border-ink [&::-webkit-search-cancel-button]:hidden"
          />
        </div>

        <Link
          href="/products"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-ink/12 bg-white px-3.5 text-xs font-medium text-ink/75 transition hover:border-ink/35 hover:text-ink"
        >
          Manage products <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={1.6} />
        </Link>
      </div>

      {bannerError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError("")} aria-label="Dismiss error" className="text-red-500 hover:text-red-700">
            <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} />
          </button>
        </div>
      )}

      {!ready ? (
        <div className="h-64 animate-pulse rounded-xl bg-white" aria-label="Loading categories" />
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-ink/8 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-ink">No matching categories</p>
          <p className="mt-1 text-sm text-ink/50">Try another search or create a new category above.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-ink/8 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-ink/8 bg-[#fafafa] text-xs font-medium text-ink/50">
                  <th className="w-14 px-5 py-3.5 font-medium">#</th>
                  <th className="px-4 py-3.5 font-medium">Category</th>
                  <th className="px-4 py-3.5 font-medium">Fabric / style note</th>
                  <th className="px-4 py-3.5 font-medium">Products</th>
                  <th className="px-5 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/6">
                {filtered.map((cat, idx) => {
                  const categoryProducts = products.filter((p) => p.category === cat.title);
                  const productCount = categoryProducts.length;
                  const activeCount = categoryProducts.filter((p) => p.active).length;
                  const previewImage = cat.image || categoryProducts[0]?.image;
                  const isEditing = editingHandle === cat.handle;

                  return (
                    <tr key={cat.handle} className="transition hover:bg-[#fafafa]">
                      <td className="px-5 py-3.5 text-xs tabular-nums text-ink/40">
                        {String(idx + 1).padStart(2, "0")}
                      </td>
                      <td className="px-4 py-3.5">
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-3">
                            <input
                              ref={editFileRef}
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleEditImageFile(e.target.files)}
                              className="hidden"
                            />
                            <div className="flex items-center gap-2">
                              {editImage ? (
                                <span className="relative block size-10 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-paper">
                                  <ProductThumb src={editImage} alt={editTitle || cat.title} sizes="40px" />
                                </span>
                              ) : (
                                <span className="flex size-10 items-center justify-center rounded-md border border-dashed border-ink/20 bg-[#fafafa] text-ink/35">
                                  <HugeiconsIcon icon={ImageUploadIcon} size={15} strokeWidth={1.6} />
                                </span>
                              )}
                              <div className="flex flex-col gap-1">
                                <button
                                  type="button"
                                  disabled={uploadingImage}
                                  onClick={() => editFileRef.current?.click()}
                                  className="text-left text-[11px] font-medium text-ink/70 underline underline-offset-2 hover:text-ink"
                                >
                                  {uploadingImage ? "Uploading..." : editImage ? "Change" : "Upload"}
                                </button>
                                {editImage && (
                                  <button
                                    type="button"
                                    onClick={() => setEditImage("")}
                                    className="text-left text-[10px] text-red-600 hover:underline"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                            <input
                              type="text"
                              aria-label="Category name"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  void saveEdit(cat.handle);
                                } else if (e.key === "Escape") {
                                  setEditingHandle(null);
                                }
                              }}
                              className="h-9 min-w-44 flex-1 rounded-lg border border-ink/20 bg-white px-3 text-sm font-medium text-ink outline-none focus:border-ink"
                            />
                          </div>
                        ) : (
                          <div className="flex items-center gap-3">
                            {previewImage ? (
                              <span className="relative block size-10 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-paper">
                                <ProductThumb src={previewImage} alt={cat.title} sizes="40px" />
                              </span>
                            ) : (
                              <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-ink/10 bg-[#fafafa] text-[10px] font-semibold uppercase text-ink/35">
                                {cat.title.slice(0, 2)}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-ink">{cat.title}</p>
                              <p className="mt-0.5 font-mono text-[11px] text-ink/40">/{cat.handle}</p>
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        {isEditing ? (
                          <input
                            type="text"
                            aria-label="Fabric or style note"
                            value={editNote}
                            onChange={(e) => setEditNote(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                saveEdit(cat.handle);
                              } else if (e.key === "Escape") {
                                setEditingHandle(null);
                              }
                            }}
                            className="h-9 w-full min-w-44 rounded-lg border border-ink/20 bg-white px-3 text-xs text-ink outline-none focus:border-ink"
                          />
                        ) : (
                          <p className="text-xs text-ink/60">{cat.note}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-ink/10 bg-[#fafafa] px-2.5 py-1 text-xs font-medium tabular-nums text-ink/75">
                          {productCount} {productCount === 1 ? "style" : "styles"}
                          <span className="text-ink/35">·</span>
                          <span className="text-ink/50">{activeCount} active</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                onClick={() => saveEdit(cat.handle)}
                                aria-label={`Save ${cat.title}`}
                                className="inline-flex h-8 items-center gap-1 rounded-md bg-ink px-2.5 text-xs font-medium text-white transition hover:bg-ink/85"
                              >
                                <HugeiconsIcon icon={Tick02Icon} size={13} strokeWidth={2} /> Save
                              </button>
                              <ActionTooltip label="Cancel edit">
                                <button
                                  type="button"
                                  onClick={() => setEditingHandle(null)}
                                  aria-label="Cancel edit"
                                  className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/55 transition hover:border-ink/35 hover:text-ink"
                                >
                                  <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.7} />
                                </button>
                              </ActionTooltip>
                            </>
                          ) : (
                            <>
                              <ActionTooltip label="Edit category">
                                <button
                                  type="button"
                                  onClick={() => startEdit(cat)}
                                  aria-label={`Edit ${cat.title}`}
                                  className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/65 transition hover:border-ink/35 hover:text-ink"
                                >
                                  <HugeiconsIcon icon={NoteEditIcon} size={15} strokeWidth={1.6} />
                                </button>
                              </ActionTooltip>
                              <ActionTooltip label="Delete category">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteError("");
                                    setBannerError("");
                                    setPendingDeleteCategory({
                                      category: cat,
                                      productCount,
                                      previewImage,
                                    });
                                  }}
                                  aria-label={`Delete ${cat.title}`}
                                  className="flex size-8 items-center justify-center rounded-md border border-ink/12 text-ink/45 transition hover:border-red-600 hover:text-red-600"
                                >
                                  <HugeiconsIcon icon={Delete02Icon} size={15} strokeWidth={1.6} />
                                </button>
                              </ActionTooltip>
                            </>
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
      )}

      {pendingDeleteCategory && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-category-title"
          onClick={() => {
            if (!deletingCategory) {
              setPendingDeleteCategory(null);
              setDeleteError("");
            }
          }}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-ink/10 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              {pendingDeleteCategory.previewImage ? (
                <div className="relative size-10 shrink-0 overflow-hidden rounded-md border border-ink/10 bg-paper">
                  <ProductThumb
                    src={pendingDeleteCategory.previewImage}
                    alt={pendingDeleteCategory.category.title}
                    sizes="40px"
                  />
                </div>
              ) : (
                <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-ink/10 bg-[#fafafa] text-[10px] font-semibold uppercase text-ink/40">
                  {pendingDeleteCategory.category.title.slice(0, 2)}
                </span>
              )}
              <div className="min-w-0">
                <h2 id="delete-category-title" className="truncate text-base font-semibold text-ink">
                  Delete &ldquo;{pendingDeleteCategory.category.title}&rdquo;?
                </h2>
                <p className="truncate font-mono text-[11px] text-ink/45">
                  /{pendingDeleteCategory.category.handle}
                </p>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              {pendingDeleteCategory.productCount > 0
                ? `${pendingDeleteCategory.productCount} ${pendingDeleteCategory.productCount === 1 ? "product is" : "products are"} assigned to this category. Move or delete those products before deleting it.`
                : "This will permanently remove the category and any unused category image from your storefront."}
            </p>

            {deleteError && (
              <p role="alert" className="mt-3 text-xs font-medium text-red-600">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deletingCategory}
                onClick={() => {
                  setPendingDeleteCategory(null);
                  setDeleteError("");
                }}
                className="h-9 rounded-lg border border-ink/15 px-4 text-xs font-medium text-ink/70 transition hover:border-ink/35 hover:text-ink disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingCategory}
                onClick={() => void confirmDeleteCategory()}
                className="h-9 rounded-lg bg-red-600 px-4 text-xs font-medium text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                {deletingCategory ? "Deleting..." : "Delete category"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
