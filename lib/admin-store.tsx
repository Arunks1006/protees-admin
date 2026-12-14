"use client";

import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import {
  FABRIC_SHADES,
  RECENT_ORDERS,
  SEED_CATEGORIES,
  SEED_PRODUCTS,
  SEED_SETTINGS,
  type AdminCategory,
  type AdminProduct,
  type RecentWhatsAppOrder,
  type StoreSettings,
  type Swatch,
} from "./catalog-seed";

export type AdminState = {
  products: AdminProduct[];
  categories: AdminCategory[];
  shades: Swatch[];
  settings: StoreSettings;
  orders: RecentWhatsAppOrder[];
};

type AdminContextValue = {
  ready: boolean;
  products: AdminProduct[];
  categories: AdminCategory[];
  shades: Swatch[];
  settings: StoreSettings;
  orders: RecentWhatsAppOrder[];
  addProduct: (product: AdminProduct) => void;
  updateProduct: (slug: string, next: AdminProduct) => void;
  deleteProduct: (slug: string) => void;
  duplicateProduct: (slug: string) => void;
  toggleProductActive: (slug: string) => void;
  addCategory: (category: { title: string; note?: string }) => AdminCategory;
  updateCategory: (handle: string, patch: { title: string; note?: string }) => { ok: boolean; error?: string };
  deleteCategory: (handle: string) => { ok: boolean; error?: string };
  addShade: (shade: Swatch) => void;
  removeShade: (name: string) => void;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  updateOrderStatus: (id: string, status: RecentWhatsAppOrder["status"]) => void;
  resetAll: () => void;
};

const STORAGE_KEY = "protees-admin-state";

const DEFAULT_STATE: AdminState = {
  products: SEED_PRODUCTS,
  categories: SEED_CATEGORIES,
  shades: FABRIC_SHADES,
  settings: SEED_SETTINGS,
  orders: RECENT_ORDERS,
};

let cache: AdminState | null = null;
const listeners = new Set<() => void>();

function read(): AdminState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!raw || typeof raw !== "object") return DEFAULT_STATE;
    const s = raw as Partial<AdminState>;
    return {
      products: Array.isArray(s.products) && s.products.length > 0 ? s.products : DEFAULT_STATE.products,
      categories: Array.isArray(s.categories) && s.categories.length > 0 ? s.categories : DEFAULT_STATE.categories,
      shades: Array.isArray(s.shades) && s.shades.length > 0 ? s.shades : DEFAULT_STATE.shades,
      settings: s.settings && typeof s.settings === "object" ? { ...DEFAULT_STATE.settings, ...s.settings } : DEFAULT_STATE.settings,
      orders: Array.isArray(s.orders) && s.orders.length > 0 ? s.orders : DEFAULT_STATE.orders,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const getSnapshot = () => (cache ??= read());
const getServerSnapshot = () => DEFAULT_STATE;

function write(next: AdminState) {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    cache = read();
    onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

const noop = () => () => {};
const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = useSyncExternalStore(noop, () => true, () => false);

  const addProduct = useCallback((product: AdminProduct) => {
    const cur = getSnapshot();
    const uniqueSlug = cur.products.some((p) => p.slug === product.slug) ? `${product.slug}-${Date.now().toString(36)}` : product.slug;
    write({ ...cur, products: [{ ...product, slug: uniqueSlug }, ...cur.products] });
  }, []);

  const updateProduct = useCallback((slug: string, next: AdminProduct) => {
    const cur = getSnapshot();
    write({
      ...cur,
      products: cur.products.map((p) => (p.slug === slug ? next : p)),
    });
  }, []);

  const deleteProduct = useCallback((slug: string) => {
    const cur = getSnapshot();
    write({
      ...cur,
      products: cur.products.filter((p) => p.slug !== slug),
    });
  }, []);

  const duplicateProduct = useCallback((slug: string) => {
    const cur = getSnapshot();
    const target = cur.products.find((p) => p.slug === slug);
    if (!target) return;
    const copySlug = `${target.slug}-copy-${Date.now().toString(36).slice(-4)}`;
    const copy: AdminProduct = { ...target, slug: copySlug, name: `${target.name} (Copy)`, label: "New" };
    write({ ...cur, products: [copy, ...cur.products] });
  }, []);

  const toggleProductActive = useCallback((slug: string) => {
    const cur = getSnapshot();
    write({
      ...cur,
      products: cur.products.map((p) => (p.slug === slug ? { ...p, active: !p.active } : p)),
    });
  }, []);

  const addCategory = useCallback((input: { title: string; note?: string }): AdminCategory => {
    const cleanTitle = input.title.trim();
    const cur = getSnapshot();
    const existing = cur.categories.find((c) => c.title.toLowerCase() === cleanTitle.toLowerCase());
    if (existing) return existing;

    const baseHandle =
      cleanTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `category-${Date.now().toString(36)}`;
    const uniqueHandle = cur.categories.some((c) => c.handle === baseHandle)
      ? `${baseHandle}-${Date.now().toString(36).slice(-4)}`
      : baseHandle;

    const created: AdminCategory = {
      handle: uniqueHandle,
      title: cleanTitle,
      note: input.note?.trim() || "Custom collection",
    };
    write({
      ...cur,
      categories: [...cur.categories, created],
    });
    return created;
  }, []);

  const updateCategory = useCallback((handle: string, patch: { title: string; note?: string }): { ok: boolean; error?: string } => {
    const cleanTitle = patch.title.trim();
    if (!cleanTitle) return { ok: false, error: "Category name cannot be empty." };
    const cur = getSnapshot();
    const target = cur.categories.find((c) => c.handle === handle);
    if (!target) return { ok: false, error: "Category not found." };
    const conflict = cur.categories.some(
      (c) => c.handle !== handle && c.title.toLowerCase() === cleanTitle.toLowerCase(),
    );
    if (conflict) return { ok: false, error: `"${cleanTitle}" already exists.` };

    const oldTitle = target.title;
    write({
      ...cur,
      categories: cur.categories.map((c) =>
        c.handle === handle
          ? { ...c, title: cleanTitle, note: patch.note?.trim() || "Custom collection" }
          : c,
      ),
      products:
        oldTitle !== cleanTitle
          ? cur.products.map((p) => (p.category === oldTitle ? { ...p, category: cleanTitle } : p))
          : cur.products,
    });
    return { ok: true };
  }, []);

  const deleteCategory = useCallback((handle: string): { ok: boolean; error?: string } => {
    const cur = getSnapshot();
    const target = cur.categories.find((c) => c.handle === handle);
    if (!target) return { ok: false, error: "Category not found." };
    const assignedCount = cur.products.filter((p) => p.category === target.title).length;
    if (assignedCount > 0) {
      return {
        ok: false,
        error: `Reassign or remove the ${assignedCount} product${assignedCount === 1 ? "" : "s"} in "${target.title}" before deleting.`,
      };
    }
    write({
      ...cur,
      categories: cur.categories.filter((c) => c.handle !== handle),
    });
    return { ok: true };
  }, []);

  const addShade = useCallback((shade: Swatch) => {
    const cleanName = shade.name.trim();
    if (!cleanName) return;
    const cur = getSnapshot();
    const exists = cur.shades.some((s) => s.name.toLowerCase() === cleanName.toLowerCase());
    if (exists) return;
    write({
      ...cur,
      shades: [...cur.shades, { name: cleanName, hex: shade.hex }],
    });
  }, []);

  const removeShade = useCallback((name: string) => {
    const cur = getSnapshot();
    if (cur.shades.length <= 1) return;
    const nextShades = cur.shades.filter((s) => s.name !== name);
    if (nextShades.length === cur.shades.length) return;
    write({
      ...cur,
      shades: nextShades,
      products: cur.products.map((p) => {
        const filtered = p.swatches.filter((s) => s.name !== name);
        const nextSwatches = filtered.length > 0 ? filtered : [nextShades[0]];
        return {
          ...p,
          swatches: nextSwatches,
          colour: p.colour === name ? nextSwatches[0].name : p.colour,
        };
      }),
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<StoreSettings>) => {
    const cur = getSnapshot();
    write({
      ...cur,
      settings: { ...cur.settings, ...patch },
    });
  }, []);

  const updateOrderStatus = useCallback((id: string, status: RecentWhatsAppOrder["status"]) => {
    const cur = getSnapshot();
    write({
      ...cur,
      orders: cur.orders.map((o) => (o.id === id ? { ...o, status } : o)),
    });
  }, []);

  const resetAll = useCallback(() => {
    write(DEFAULT_STATE);
  }, []);

  const value = useMemo<AdminContextValue>(
    () => ({
      ready,
      products: state.products,
      categories: state.categories,
      shades: state.shades,
      settings: state.settings,
      orders: state.orders,
      addProduct,
      updateProduct,
      deleteProduct,
      duplicateProduct,
      toggleProductActive,
      addCategory,
      updateCategory,
      deleteCategory,
      addShade,
      removeShade,
      updateSettings,
      updateOrderStatus,
      resetAll,
    }),
    [ready, state, addProduct, updateProduct, deleteProduct, duplicateProduct, toggleProductActive, addCategory, updateCategory, deleteCategory, addShade, removeShade, updateSettings, updateOrderStatus, resetAll],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside <AdminProvider>");
  return ctx;
}
