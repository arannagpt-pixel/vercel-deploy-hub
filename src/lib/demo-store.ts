import { useSyncExternalStore } from "react";

export type Product = {
  id: number;
  name: string;
  game: string;
  imageUrl: string;
  downloadUrl: string;
  status: "safe" | "on_process" | "maintenance" | "unsafe";
  plans: Plan[];
};

export type Plan = {
  id: number;
  durationDays: number;
  label: string;        // e.g. "1 Day", "30 Days"
  costPrice: number;    // admin cost
  resellerPrice: number;// sold to reseller
  stock: number;        // derived from keys.length (kept in sync)
  keys: string[];       // pool of license keys; first one is delivered on purchase
};

export type Order = {
  id: number;
  resellerId: number;
  resellerName: string;
  productId: number;
  productName: string;
  planId: number;
  durationDays: number;
  price: number;       // sold price
  costPrice: number;   // admin's cost
  key: string;
  status: "completed";
  createdAt: string;
};

export type Reseller = {
  id: number;
  username: string;
  email: string;
  password: string;
  balance: number;
  parentId: number | null;
  canCreateSubseller: boolean;
  hiddenProductIds?: number[];
  hidePrices?: boolean;
  priceOverrides?: Record<string, number>;
};

export type Announcement = { id: number; title: string; body: string; createdAt: string; active: boolean };

export type DemoState = {
  resellers: Reseller[];
  products: Product[];
  orders: Order[];
  txns: { id: number; resellerId: number; type: "credit" | "debit"; amount: number; note: string; createdAt: string }[];
  announcements: Announcement[];
  session: { kind: "admin" | "reseller"; id: number } | null;
  adminCreds: { email: string; password: string };
};

const KEY = "demo_panel_state_v4";

function demoKeys(prefix: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => `${prefix}-${String(i + 1).padStart(4, "0")}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`);
}

function seed(): DemoState {
  return {
    resellers: [
      { id: 1, username: "demoseller", email: "demo@nm.com", password: "demo", balance: 250, parentId: null, canCreateSubseller: true, hiddenProductIds: [], hidePrices: false, priceOverrides: {} },
      { id: 2, username: "subuser", email: "sub@nm.com", password: "sub", balance: 40, parentId: 1, canCreateSubseller: false, hiddenProductIds: [], hidePrices: false, priceOverrides: {} },
    ],
    products: [
      {
        id: 1, name: "ZOLO CHEAT", game: "ANDROID NON ROOT CHEAT", imageUrl: "",
        downloadUrl: "https://example.com/zolo.apk", status: "safe",
        plans: [
          { id: 101, durationDays: 1,  label: "1 Day",   costPrice: 0.3, resellerPrice: 0.5, stock: 53, keys: demoKeys("ZOLO1D", 53) },
          { id: 102, durationDays: 3,  label: "3 Days",  costPrice: 1.2, resellerPrice: 2,   stock: 7,  keys: demoKeys("ZOLO3D", 7) },
          { id: 103, durationDays: 7,  label: "7 Days",  costPrice: 2,   resellerPrice: 3,   stock: 7,  keys: demoKeys("ZOLO7D", 7) },
          { id: 104, durationDays: 14, label: "14 Days", costPrice: 2.5, resellerPrice: 4,   stock: 5,  keys: demoKeys("ZOLO14D", 5) },
          { id: 105, durationDays: 30, label: "30 Days", costPrice: 3,   resellerPrice: 5,   stock: 10, keys: demoKeys("ZOLO30D", 10) },
          { id: 106, durationDays: 60, label: "60 Days", costPrice: 4,   resellerPrice: 6,   stock: 5,  keys: demoKeys("ZOLO60D", 5) },
        ],
      },
      {
        id: 2, name: "SHIELD CHEAT", game: "ANDROID NON ROOT CHEAT", imageUrl: "",
        downloadUrl: "https://example.com/shield.apk", status: "safe",
        plans: [
          { id: 201, durationDays: 1, label: "1 Day", costPrice: 1.5, resellerPrice: 2.5, stock: 2, keys: demoKeys("SHIELD1D", 2) },
        ],
      },
    ],
    orders: [],
    txns: [
      { id: 1, resellerId: 1, type: "credit", amount: 300, note: "Top-up by admin", createdAt: new Date(Date.now() - 172800000).toISOString() },
      { id: 2, resellerId: 1, type: "debit", amount: 5, note: "Order #1001", createdAt: new Date(Date.now() - 86400000).toISOString() },
    ],
    announcements: [
      { id: 1, title: "Welcome to DEMO PANEL", body: "This is a UI demo — all data resets if you clear browser storage.", createdAt: new Date().toISOString(), active: true },
    ],
    session: null,
    adminCreds: { email: "admin@nm.com", password: "admin" },
  };
}

let state: DemoState = (() => {
  if (typeof window === "undefined") return seed();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (!parsed.adminCreds) parsed.adminCreds = { email: "admin@nm.com", password: "admin" };
      return parsed;
    }
  } catch { /* ignore */ }
  const s = seed();
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* ignore */ }
  return s;
})();

const listeners = new Set<() => void>();
function emit() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

export function getState(): DemoState { return state; }
export function setState(updater: (s: DemoState) => DemoState) {
  state = updater(state);
  emit();
}

export function useDemo<T>(selector: (s: DemoState) => T): T {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => selector(state),
    () => selector(state),
  );
}

// Admin creds (demo)
export const ADMIN_EMAIL = "admin@nm.com";
export const ADMIN_PASSWORD = "admin";

export function resetDemo() {
  state = seed();
  emit();
}

export const fmt = (n: number) => "$" + n.toFixed(2).replace(/\.?0+$/, "");
export const fmtSuffix = (n: number) => n.toFixed(2).replace(/\.?0+$/, "") + "$";
export const fmtDate = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

let _nextId = Math.max(
  9000,
  ...state.resellers.map((x) => x.id),
  ...state.products.map((x) => x.id),
  ...state.orders.map((x) => x.id),
  ...state.txns.map((x) => x.id),
  ...state.announcements.map((x) => x.id),
  ...state.products.flatMap((x) => x.plans.map((p) => p.id)),
);
export const nextId = () => ++_nextId;