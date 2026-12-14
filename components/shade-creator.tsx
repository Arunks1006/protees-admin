"use client";

import { useState } from "react";
import { formatRgb, parseColorInputToHex } from "@/lib/color-utils";
import type { Swatch } from "@/lib/catalog-seed";

export function ShadeCreator({
  existingShades,
  onAdd,
  onCancel,
}: {
  existingShades: Swatch[];
  onAdd: (shade: Swatch) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState("");
  const [hex, setHex] = useState("#2A4B7C");
  const [rgbInput, setRgbInput] = useState(() => formatRgb("#2A4B7C"));
  const [error, setError] = useState("");

  const handlePickerChange = (nextHex: string) => {
    const upper = nextHex.toUpperCase();
    setHex(upper);
    setRgbInput(formatRgb(upper));
    setError("");
  };

  const handleRgbChange = (value: string) => {
    setRgbInput(value);
    const parsed = parseColorInputToHex(value);
    if (parsed) {
      setHex(parsed);
      setError("");
    }
  };

  const handleCreate = () => {
    const cleanName = name.trim();
    if (!cleanName) {
      setError("Enter a color name.");
      return;
    }
    if (existingShades.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
      setError(`"${cleanName}" already exists in fabric shades.`);
      return;
    }
    const parsedHex = parseColorInputToHex(rgbInput);
    if (!parsedHex) {
      setError("Enter valid RGB values from 0–255 (e.g. 42, 75, 124 or rgb(42, 75, 124)).");
      return;
    }

    onAdd({ name: cleanName, hex: parsedHex });
    setName("");
    setError("");
  };

  const onEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCreate();
    }
  };

  return (
    <div className="mt-2.5 rounded-xl border border-ink/12 bg-[#fafafa] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-ink">New fabric color</p>
        <span className="text-[11px] font-mono text-ink/45">{hex}</span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="new-shade-name" className="text-[11px] font-medium text-ink/60">
            Color name
          </label>
          <input
            id="new-shade-name"
            type="text"
            placeholder="e.g. Forest Olive"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            onKeyDown={onEnter}
            className="mt-1 h-9 w-full rounded-lg border border-ink/15 bg-white px-3 text-xs text-ink outline-none placeholder:text-ink/35 focus:border-ink"
          />
        </div>

        <div>
          <label htmlFor="new-shade-rgb" className="text-[11px] font-medium text-ink/60">
            RGB code
          </label>
          <div className="mt-1 flex items-center gap-2">
            <label
              title="Open color picker"
              className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-ink/15 bg-white p-1 transition hover:border-ink/40"
            >
              <span className="size-full rounded-md ring-1 ring-ink/10" style={{ background: hex }} />
              <input
                type="color"
                aria-label="Pick fabric color"
                value={hex}
                onChange={(e) => handlePickerChange(e.target.value)}
                className="sr-only"
              />
            </label>
            <input
              id="new-shade-rgb"
              type="text"
              placeholder="42, 75, 124"
              value={rgbInput}
              onChange={(e) => handleRgbChange(e.target.value)}
              onKeyDown={onEnter}
              className="h-9 min-w-0 flex-1 rounded-lg border border-ink/15 bg-white px-3 font-mono text-xs text-ink outline-none placeholder:text-ink/35 focus:border-ink"
            />
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-ink/45">Click the swatch for color picker or enter RGB (e.g. 42, 75, 124)</p>
        <div className="flex items-center gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-8 rounded-md border border-ink/12 bg-white px-2.5 text-[11px] font-medium text-ink/65 transition hover:border-ink/30 hover:text-ink"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={handleCreate}
            className="h-8 rounded-md bg-ink px-3 text-[11px] font-medium text-white transition hover:bg-ink/85"
          >
            Add color
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
