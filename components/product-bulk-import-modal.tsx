"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CheckmarkCircle01Icon,
  ImageUploadIcon,
} from "@hugeicons/core-free-icons";
import { ActionTooltip } from "@/components/ui/tooltip";
import {
  MAX_BULK_IMPORT_BYTES,
  MAX_BULK_IMPORT_ROWS,
  buildBulkImportCsvTemplate,
  validateBulkImportCsv,
  verifyImportImageUrls,
  type BulkImportRow,
} from "@/lib/bulk-import";
import {
  rupee,
  type AdminCategory,
  type AdminProduct,
  type Swatch,
} from "@/lib/catalog-seed";

export function ProductBulkImportModal({
  open,
  onClose,
  products,
  categories,
  shades,
  onBulkImport,
}: {
  open: boolean;
  onClose: () => void;
  products: AdminProduct[];
  categories: AdminCategory[];
  shades: Swatch[];
  onBulkImport: (items: AdminProduct[]) => Promise<AdminProduct[]>;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadGenRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fatalError, setFatalError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [rows, setRows] = useState<BulkImportRow[]>([]);
  const [verifyingImages, setVerifyingImages] = useState(false);
  const [verifyProgress, setVerifyProgress] = useState<{ checked: number; total: number }>({
    checked: 0,
    total: 0,
  });
  const [importing, setImporting] = useState(false);

  const resetState = useCallback(() => {
    uploadGenRef.current++;
    setFileName("");
    setFatalError("");
    setSubmitError("");
    setRows([]);
    setVerifyingImages(false);
    setVerifyProgress({ checked: 0, total: 0 });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  const handleClose = useCallback(() => {
    if (importing) return;
    resetState();
    onClose();
  }, [importing, resetState, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !importing) {
        handleClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, importing, handleClose]);

  const validRows = useMemo(() => rows.filter((r) => r.errors.length === 0 && r.product), [rows]);
  const invalidRows = useMemo(() => rows.filter((r) => r.errors.length > 0), [rows]);

  if (!open) return null;

  const handleDownloadTemplate = () => {
    const csv = buildBulkImportCsvTemplate(categories, shades);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "protees-products-template.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleCsvFile = async (file: File | null | undefined) => {
    if (!file) return;
    const gen = ++uploadGenRef.current;
    setFileName("");
    setFatalError("");
    setSubmitError("");
    setRows([]);
    setVerifyingImages(false);
    setVerifyProgress({ checked: 0, total: 0 });
    if (fileInputRef.current) fileInputRef.current.value = "";

    const lower = file.name.toLowerCase();
    if (!lower.endsWith(".csv") && file.type !== "text/csv" && file.type !== "application/vnd.ms-excel") {
      setFatalError("Please upload a .csv file (comma-separated values exported from Excel or Google Sheets).");
      return;
    }
    if (file.size === 0) {
      setFatalError("The selected CSV file is empty.");
      return;
    }
    if (file.size > MAX_BULK_IMPORT_BYTES) {
      setFatalError("CSV file must be smaller than 2 MB.");
      return;
    }

    setFileName(file.name);
    let rawText = "";
    try {
      rawText = await file.text();
    } catch {
      if (gen === uploadGenRef.current) {
        setFatalError("Could not read the uploaded file.");
      }
      return;
    }

    if (gen !== uploadGenRef.current) return;

    const parsed = validateBulkImportCsv(rawText, {
      existingProducts: products,
      categories,
      shades,
    });

    if (parsed.fatalError) {
      setFatalError(parsed.fatalError);
      return;
    }

    setRows(parsed.rows);

    const hasCandidateImages = parsed.rows.some((r) => r.product !== null);
    if (hasCandidateImages) {
      setVerifyingImages(true);
      try {
        const checked = await verifyImportImageUrls(parsed.rows, (done, total) => {
          if (gen === uploadGenRef.current) {
            setVerifyProgress({ checked: done, total });
          }
        });
        if (gen === uploadGenRef.current) {
          setRows(checked);
        }
      } finally {
        if (gen === uploadGenRef.current) {
          setVerifyingImages(false);
        }
      }
    }
  };

  const handleDropInvalidRows = () => {
    setRows((prev) => prev.filter((r) => r.errors.length === 0 && r.product));
    setSubmitError("");
  };

  const handleImport = async () => {
    if (verifyingImages || importing || invalidRows.length > 0 || validRows.length === 0) {
      return;
    }
    setSubmitError("");
    setImporting(true);
    try {
      const payload = validRows.map((r) => r.product!);
      await onBulkImport(payload);
      resetState();
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Bulk import failed. No products were added.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-import-title"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-ink/8 px-6 py-4">
          <div>
            <p className="text-xs font-medium text-ink/45">Catalog CSV</p>
            <h2 id="bulk-import-title" className="text-lg font-semibold text-ink">
              Bulk import products
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="h-9 rounded-lg border border-ink/15 bg-white px-3.5 text-xs font-medium text-ink transition hover:border-ink"
            >
              Download template CSV
            </button>
            <ActionTooltip label="Close" side="left">
              <button
                type="button"
                disabled={importing}
                onClick={handleClose}
                aria-label="Close bulk import modal"
                className="flex size-9 items-center justify-center rounded-md text-ink/60 hover:bg-paper hover:text-ink disabled:opacity-50"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={1.6} />
              </button>
            </ActionTooltip>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <div className="rounded-xl border border-ink/8 bg-[#fafafa] p-3.5 text-xs text-ink/70">
            <p className="font-medium text-ink">Simple CSV rules (max {MAX_BULK_IMPORT_ROWS} rows per file):</p>
            <p className="mt-1 leading-relaxed text-ink/60">
              Required columns: <code className="font-mono text-ink">name</code>,{" "}
              <code className="font-mono text-ink">category</code>,{" "}
              <code className="font-mono text-ink">shades</code>,{" "}
              <code className="font-mono text-ink">price</code>,{" "}
              <code className="font-mono text-ink">mrp</code>,{" "}
              <code className="font-mono text-ink">images</code>. Leave{" "}
              <code className="font-mono text-ink">slug</code> blank to auto-generate one from{" "}
              <code className="font-mono text-ink">name</code>. Separate multiple shades, sizes (
              <code className="font-mono text-ink">S|M|L</code>), image links, or highlights with{" "}
              <code className="font-mono text-ink">|</code>. Categories and shades must match your existing catalog.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => void handleCsvFile(e.target.files?.[0])}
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
              void handleCsvFile(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-xl border border-dashed p-5 text-center transition ${
              dragging ? "border-ink bg-paper" : "border-ink/20 bg-white hover:border-ink/40"
            }`}
          >
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={verifyingImages || importing}
              className="mx-auto flex flex-col items-center gap-2 disabled:opacity-50"
            >
              <span className="flex size-10 items-center justify-center rounded-lg border border-ink/10 bg-[#fafafa] text-ink/70">
                <HugeiconsIcon icon={ImageUploadIcon} size={18} strokeWidth={1.6} />
              </span>
              <span className="text-xs font-medium text-ink">
                {fileName ? `Loaded: ${fileName} (click to choose another CSV)` : "Click to choose a CSV file or drag & drop"}
              </span>
              <span className="text-[11px] text-ink/45">Up to {MAX_BULK_IMPORT_ROWS} products · Max 2 MB</span>
            </button>
          </div>

          {fatalError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-xs font-medium text-red-700">
              {fatalError}
            </div>
          )}

          {submitError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50/70 px-4 py-3 text-xs font-medium text-red-700">
              {submitError}
            </div>
          )}

          {verifyingImages && (
            <div className="rounded-xl border border-ink/10 bg-paper/50 px-4 py-2.5 text-xs font-medium text-ink/75">
              Verifying image URLs ({verifyProgress.checked} / {verifyProgress.total})…
            </div>
          )}

          {rows.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-md border border-ink/12 bg-[#fafafa] px-2.5 py-1 font-medium text-ink">
                    {rows.length} rows parsed
                  </span>
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                    {validRows.length} valid
                  </span>
                  {invalidRows.length > 0 && (
                    <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700">
                      {invalidRows.length} with errors
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {invalidRows.length > 0 && validRows.length > 0 && (
                    <button
                      type="button"
                      onClick={handleDropInvalidRows}
                      disabled={verifyingImages || importing}
                      className="rounded-md border border-ink/15 px-2.5 py-1 text-[11px] font-medium text-ink/70 transition hover:border-ink hover:text-ink"
                    >
                      Remove {invalidRows.length} invalid row{invalidRows.length === 1 ? "" : "s"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={resetState}
                    disabled={verifyingImages || importing}
                    className="rounded-md border border-ink/15 px-2.5 py-1 text-[11px] font-medium text-ink/60 transition hover:border-ink/35 hover:text-ink"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="max-h-72 overflow-auto rounded-xl border border-ink/10">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="sticky top-0 bg-[#fafafa] text-[11px] font-medium text-ink/55">
                    <tr>
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-3 py-2.5">Product</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Price / MRP</th>
                      <th className="px-3 py-2.5">Sizes &amp; Shades</th>
                      <th className="px-3 py-2.5">Validation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/8 bg-white">
                    {rows.map((row, index) => {
                      const ok = row.errors.length === 0 && row.product !== null;
                      return (
                        <tr key={`${index}-${row.rowNumber}`} className={ok ? "" : "bg-red-50/35"}>
                          <td
                            className="px-3 py-2.5 align-top font-mono text-ink/50"
                            title={`CSV line ${row.rowNumber}`}
                          >
                            {index + 1}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            <p className="font-medium text-ink">{row.rawName}</p>
                            {row.slug && <p className="font-mono text-[10px] text-ink/45">/{row.slug}</p>}
                          </td>
                          <td className="px-3 py-2.5 align-top text-ink/70">{row.rawCategory}</td>
                          <td className="px-3 py-2.5 align-top whitespace-nowrap text-ink/80">
                            {row.product ? `${rupee(row.product.price)} / ${rupee(row.product.mrp)}` : "—"}
                          </td>
                          <td className="px-3 py-2.5 align-top text-ink/65">
                            {row.product ? (
                              <div className="space-y-0.5">
                                <p>{row.product.sizes?.join(", ") ?? "S–3XL"}</p>
                                <p className="text-[11px] text-ink/50">
                                  {row.product.swatches.map((s) => s.name).join(", ")}
                                </p>
                              </div>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-2.5 align-top">
                            {ok ? (
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                                <HugeiconsIcon icon={CheckmarkCircle01Icon} size={14} strokeWidth={2} />
                                Ready
                              </span>
                            ) : (
                              <ul className="list-disc space-y-0.5 pl-4 text-[11px] font-medium text-red-700">
                                {row.errors.map((err, idx) => (
                                  <li key={idx}>{err}</li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-ink/8 bg-[#fafafa] px-6 py-4">
          <p className="text-[11px] text-ink/55">
            {invalidRows.length > 0
              ? "Fix invalid rows (or remove them above) before importing."
              : validRows.length > 0
                ? "All products validated — ready to import atomically."
                : "Upload a CSV file or download the template to begin."}
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={importing}
              onClick={handleClose}
              className="h-10 rounded-lg border border-ink/15 bg-white px-4 text-xs font-medium text-ink/70 transition hover:border-ink/35 hover:text-ink disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleImport()}
              disabled={verifyingImages || importing || validRows.length === 0 || invalidRows.length > 0}
              className="h-10 rounded-lg bg-ink px-5 text-xs font-medium text-white transition hover:bg-ink/85 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importing
                ? "Importing..."
                : `Import ${validRows.length} product${validRows.length === 1 ? "" : "s"}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
