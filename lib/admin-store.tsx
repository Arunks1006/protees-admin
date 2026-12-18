"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import {
  FABRIC_SHADES,
  SEED_CATEGORIES,
  SEED_SETTINGS,
  type AdminCategory,
  type AdminProduct,
  type RecentWhatsAppOrder,
  type StoreSettings,
  type Swatch,
} from "./catalog-seed";
import { normalizeOrderStatus } from "./order-helpers";

export type OrdersSummary = {
  totalOrders: number;
  confirmedRevenue: number;
  pendingChatVolume: number;
  averageConfirmedOrderValue: number;
  countsByStatus: Record<RecentWhatsAppOrder["status"], number>;
};

export type AdminState = {
  products: AdminProduct[];
  categories: AdminCategory[];
  shades: Swatch[];
  settings: StoreSettings;
  orders: RecentWhatsAppOrder[];
  ordersSummary: OrdersSummary;
};

type ActionResult = Promise<{ ok: boolean; error?: string }>;

type AdminContextValue = {
  ready: boolean;
  syncError: string;
  products: AdminProduct[];
  categories: AdminCategory[];
  shades: Swatch[];
  settings: StoreSettings;
  orders: RecentWhatsAppOrder[];
  ordersSummary: OrdersSummary;
  addProduct: (product: AdminProduct) => Promise<void>;
  bulkAddProducts: (items: AdminProduct[]) => Promise<AdminProduct[]>;
  updateProduct: (slug: string, next: AdminProduct) => Promise<void>;
  deleteProduct: (slug: string) => Promise<void>;
  duplicateProduct: (slug: string) => Promise<void>;
  toggleProductActive: (slug: string) => Promise<void>;
  addCategory: (category: { title: string; note?: string; image?: string }) => Promise<AdminCategory | null>;
  updateCategory: (handle: string, patch: { title: string; note?: string; image?: string }) => ActionResult;
  deleteCategory: (handle: string) => ActionResult;
  addShade: (shade: Swatch) => Promise<void>;
  removeShade: (name: string) => Promise<void>;
  updateSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  updateOrderStatus: (
    id: string,
    status: RecentWhatsAppOrder["status"],
    extra?: { note?: string; tracking?: RecentWhatsAppOrder["tracking"] },
  ) => Promise<void>;
  findOrderById: (id: string) => Promise<RecentWhatsAppOrder | null>;
};

const EMPTY_SUMMARY: OrdersSummary = {
  totalOrders: 0,
  confirmedRevenue: 0,
  pendingChatVolume: 0,
  averageConfirmedOrderValue: 0,
  countsByStatus: {
    Enquiry: 0,
    Confirmed: 0,
    Delivered: 0,
    Cancelled: 0,
  },
};

const INITIAL_STATE: AdminState = {
  products: [],
  categories: SEED_CATEGORIES,
  shades: FABRIC_SHADES,
  settings: SEED_SETTINGS,
  orders: [],
  ordersSummary: EMPTY_SUMMARY,
};

type BackendOrderDto = {
  orderId: string;
  customer: { name: string; phone: string; email?: string };
  address?: {
    label?: string;
    recipient?: string;
    phone?: string;
    line1?: string;
    landmark?: string;
    city?: string;
    state?: string;
    pincode?: string;
  };
  items: Array<{
    slug: string;
    name: string;
    colour: string;
    size: string;
    qty: number;
    price: number;
    lineTotal: number;
    image?: string;
  }>;
  subtotal?: number;
  shipping?: number;
  total: number;
  note?: string;
  tracking?: {
    courier?: string;
    trackingNumber?: string;
    trackingUrl?: string;
  };
  status: string;
  statusHistory?: Array<{
    status: string;
    at: string;
    note?: string;
    updatedBy?: string;
  }>;
  createdAt: string;
  confirmedAt?: string;
  updatedAt?: string;
  expiresAt?: string;
};

function formatOrderDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatAddressSummary(addr?: BackendOrderDto["address"]): string {
  if (!addr) return "";
  const street = [addr.line1, addr.landmark].filter(Boolean).join(", ");
  const region = [addr.city, addr.state].filter(Boolean).join(", ");
  const tail = addr.pincode ? `${region}${region ? " - " : ""}${addr.pincode}` : region;
  return [street, tail].filter(Boolean).join(", ");
}

function mapBackendOrder(o: BackendOrderDto): RecentWhatsAppOrder {
  return {
    id: o.orderId,
    customer: o.customer?.name || "Customer",
    phone: o.customer?.phone || o.address?.phone,
    email: o.customer?.email,
    recipient: o.address?.recipient,
    addressLabel: o.address?.label,
    addressPhone: o.address?.phone,
    city: o.address?.city || "India",
    addressSummary: formatAddressSummary(o.address),
    itemsSummary:
      o.items?.map((i) => `${i.name} (${i.size}) × ${i.qty}`).join(", ") || "Order items",
    items: o.items,
    subtotal: o.subtotal,
    shipping: o.shipping,
    total: o.total,
    payment: o.note?.toLowerCase().includes("cod") ? "Cash on Delivery" : "UPI on WhatsApp",
    status: normalizeOrderStatus(o.status),
    statusHistory: o.statusHistory?.map((entry) => ({
      ...entry,
      status: normalizeOrderStatus(entry.status),
    })),
    note: o.note,
    tracking: o.tracking,
    date: formatOrderDate(o.createdAt),
    createdAt: o.createdAt,
    confirmedAt: o.confirmedAt,
    updatedAt: o.updatedAt,
    expiresAt: o.expiresAt,
  };
}

async function proxyJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/proxy${path}`, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const payload = (await res.json().catch(() => ({}))) as T & {
    success?: boolean;
    message?: string;
    error?: unknown;
  };
  if (!res.ok) {
    const errObj =
      payload.error && typeof payload.error === "object"
        ? (payload.error as { message?: string })
        : null;
    const msg =
      (typeof payload.message === "string" && payload.message) ||
      (typeof payload.error === "string" && payload.error) ||
      errObj?.message ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return payload;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<AdminState>(INITIAL_STATE);
  const [ready, setReady] = useState(false);
  const [syncError, setSyncError] = useState("");

  const loadAll = useCallback(async () => {
    try {
      const [prodRes, catRes, shadeRes, settingsRes, ordersRes, summaryRes] = await Promise.all([
        proxyJson<{ data: AdminProduct[] }>("/products?limit=100"),
        proxyJson<{ data: AdminCategory[] }>("/categories"),
        proxyJson<{ data: Swatch[] }>("/shades"),
        proxyJson<{ data: StoreSettings }>("/settings"),
        proxyJson<{ data: BackendOrderDto[] }>("/orders?limit=100"),
        proxyJson<{ data: OrdersSummary }>("/orders/summary"),
      ]);

      setState({
        products: prodRes.data ?? [],
        categories: catRes.data ?? [],
        shades: shadeRes.data ?? [],
        settings: { ...SEED_SETTINGS, ...(settingsRes.data ?? {}) },
        orders: (ordersRes.data ?? []).map(mapBackendOrder),
        ordersSummary: summaryRes.data ?? EMPTY_SUMMARY,
      });
      setSyncError("");
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : "Could not load store data.");
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/login")) {
      return;
    }
    let active = true;
    (async () => {
      if (active) await loadAll();
    })();
    return () => {
      active = false;
    };
  }, [pathname, loadAll]);

  const addProduct = useCallback(async (product: AdminProduct) => {
    const res = await proxyJson<{ data: AdminProduct }>("/products", {
      method: "POST",
      body: JSON.stringify(product),
    });
    setState((prev) => ({
      ...prev,
      products: [res.data, ...prev.products],
    }));
  }, []);

  const bulkAddProducts = useCallback(async (items: AdminProduct[]): Promise<AdminProduct[]> => {
    const res = await proxyJson<{ data: AdminProduct[] }>("/products/bulk", {
      method: "POST",
      body: JSON.stringify({ items }),
    });
    const created = res.data ?? [];
    if (created.length > 0) {
      setState((prev) => ({
        ...prev,
        products: [...created, ...prev.products],
      }));
    }
    return created;
  }, []);

  const updateProduct = useCallback(
    async (slug: string, next: AdminProduct) => {
      const existing = state.products.find((p) => p.slug === slug);
      const targetKey = existing?.id ?? slug;
      const res = await proxyJson<{ data: AdminProduct }>(`/products/${encodeURIComponent(targetKey)}`, {
        method: "PATCH",
        body: JSON.stringify(next),
      });
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.slug === slug ? res.data : p)),
        settings:
          prev.settings.productOfTheWeekSlug === slug
            ? {
                ...prev.settings,
                productOfTheWeekSlug: res.data.active ? res.data.slug : undefined,
              }
            : prev.settings,
      }));
    },
    [state.products],
  );

  const deleteProduct = useCallback(
    async (slug: string) => {
      const existing = state.products.find((p) => p.slug === slug);
      const targetKey = existing?.id ?? slug;
      await proxyJson(`/products/${encodeURIComponent(targetKey)}`, { method: "DELETE" });
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.slug !== slug),
        settings:
          prev.settings.productOfTheWeekSlug === slug
            ? { ...prev.settings, productOfTheWeekSlug: undefined }
            : prev.settings,
      }));
    },
    [state.products],
  );

  const duplicateProduct = useCallback(
    async (slug: string) => {
      const target = state.products.find((p) => p.slug === slug);
      if (!target) return;
      const copySlug = `${target.slug}-copy-${Date.now().toString(36).slice(-4)}`;
      const { id: _id, ...rest } = target;
      void _id;
      const copy: AdminProduct = {
        ...rest,
        slug: copySlug,
        name: `${target.name} (Copy)`,
        label: "New",
      };
      const res = await proxyJson<{ data: AdminProduct }>("/products", {
        method: "POST",
        body: JSON.stringify(copy),
      });
      setState((prev) => ({
        ...prev,
        products: [res.data, ...prev.products],
      }));
    },
    [state.products],
  );

  const toggleProductActive = useCallback(
    async (slug: string) => {
      const target = state.products.find((p) => p.slug === slug);
      if (!target) return;
      const targetKey = target.id ?? slug;
      const res = await proxyJson<{ data: AdminProduct }>(`/products/${encodeURIComponent(targetKey)}`, {
        method: "PATCH",
        body: JSON.stringify({ active: !target.active }),
      });
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.slug === slug ? res.data : p)),
        settings:
          prev.settings.productOfTheWeekSlug === slug && !res.data.active
            ? { ...prev.settings, productOfTheWeekSlug: undefined }
            : prev.settings,
      }));
    },
    [state.products],
  );

  const addCategory = useCallback(
    async (input: { title: string; note?: string; image?: string }): Promise<AdminCategory | null> => {
      const res = await proxyJson<{ data: AdminCategory }>("/categories", {
        method: "POST",
        body: JSON.stringify(input),
      });
      setState((prev) => {
        const exists = prev.categories.some((c) => c.handle === res.data.handle);
        return {
          ...prev,
          categories: exists
            ? prev.categories
            : [...prev.categories, res.data],
        };
      });
      return res.data;
    },
    [],
  );

  const updateCategory = useCallback(
    async (handle: string, patch: { title: string; note?: string; image?: string }): ActionResult => {
      try {
        const prevCat = state.categories.find((c) => c.handle === handle);
        const res = await proxyJson<{ data: AdminCategory }>(
          `/categories/${encodeURIComponent(handle)}`,
          {
            method: "PATCH",
            body: JSON.stringify(patch),
          },
        );
        setState((prev) => ({
          ...prev,
          categories: prev.categories.map((c) => (c.handle === handle ? res.data : c)),
          products:
            prevCat && prevCat.title !== res.data.title
              ? prev.products.map((p) =>
                  p.category === prevCat.title ? { ...p, category: res.data.title } : p,
                )
              : prev.products,
        }));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Could not update category." };
      }
    },
    [state.categories],
  );

  const deleteCategory = useCallback(async (handle: string): ActionResult => {
    try {
      await proxyJson(`/categories/${encodeURIComponent(handle)}`, { method: "DELETE" });
      setState((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.handle !== handle),
      }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Could not delete category." };
    }
  }, []);

  const addShade = useCallback(async (shade: Swatch) => {
    const res = await proxyJson<{ data: Swatch }>("/shades", {
      method: "POST",
      body: JSON.stringify(shade),
    });
    setState((prev) => {
      const exists = prev.shades.some(
        (s) => s.name.toLowerCase() === res.data.name.toLowerCase(),
      );
      return exists ? prev : { ...prev, shades: [...prev.shades, res.data] };
    });
  }, []);

  const removeShade = useCallback(async (name: string) => {
    await proxyJson(`/shades/${encodeURIComponent(name)}`, { method: "DELETE" });
    setState((prev) => {
      const nextShades = prev.shades.filter((s) => s.name !== name);
      return {
        ...prev,
        shades: nextShades,
        products: prev.products.map((p) => {
          const filtered = p.swatches.filter((s) => s.name !== name);
          const nextSwatches =
            filtered.length > 0 ? filtered : nextShades[0] ? [nextShades[0]] : [];
          return {
            ...p,
            swatches: nextSwatches,
            colour:
              p.colour === name && nextSwatches[0] ? nextSwatches[0].name : p.colour,
          };
        }),
      };
    });
  }, []);

  const updateSettings = useCallback(async (patch: Partial<StoreSettings>) => {
    const res = await proxyJson<{ data: StoreSettings }>("/settings", {
      method: "PATCH",
      body: JSON.stringify(patch),
    });
    setState((prev) => ({
      ...prev,
      settings: res.data,
    }));
  }, []);

  const updateOrderStatus = useCallback(
    async (
      id: string,
      status: RecentWhatsAppOrder["status"],
      extra?: { note?: string; tracking?: RecentWhatsAppOrder["tracking"] },
    ) => {
      await proxyJson(`/orders/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status, ...extra }),
      });
      const [ordersRes, summaryRes] = await Promise.all([
        proxyJson<{ data: BackendOrderDto[] }>("/orders?limit=100"),
        proxyJson<{ data: OrdersSummary }>("/orders/summary"),
      ]);
      setState((prev) => ({
        ...prev,
        orders: (ordersRes.data ?? []).map(mapBackendOrder),
        ordersSummary: summaryRes.data ?? prev.ordersSummary,
      }));
    },
    [],
  );

  const findOrderById = useCallback(async (id: string): Promise<RecentWhatsAppOrder | null> => {
    const clean = id.trim().toUpperCase();
    if (!clean) return null;
    const res = await proxyJson<{ data: BackendOrderDto[] }>(
      `/orders?search=${encodeURIComponent(clean)}&limit=10`,
    );
    const match = (res.data ?? []).find((o) => o.orderId.toUpperCase() === clean);
    return match ? mapBackendOrder(match) : null;
  }, []);

  const effectiveReady = pathname.startsWith("/login") || ready;

  const value = useMemo<AdminContextValue>(
    () => ({
      ready: effectiveReady,
      syncError,
      products: state.products,
      categories: state.categories,
      shades: state.shades,
      settings: state.settings,
      orders: state.orders,
      ordersSummary: state.ordersSummary,
      addProduct,
      bulkAddProducts,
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
      findOrderById,
    }),
    [
      effectiveReady,
      syncError,
      state,
      addProduct,
      bulkAddProducts,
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
      findOrderById,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside <AdminProvider>");
  return ctx;
}
