import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartLine } from "../lib/types";

interface CartState {
  lines: CartLine[];
  coupon: { code: string; discount: number } | null;
  add: (l: CartLine) => void;
  setQty: (variantId: string, qty: number) => void;
  remove: (variantId: string) => void;
  setCoupon: (c: CartState["coupon"]) => void;
  clear: () => void;
  subtotal: () => number;
  count: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      coupon: null,
      add: (l) =>
        set((s) => {
          const ex = s.lines.find((x) => x.variantId === l.variantId);
          if (ex) return { lines: s.lines.map((x) => x.variantId === l.variantId ? { ...x, qty: Math.min(x.qty + l.qty, x.maxStock) } : x), coupon: null };
          return { lines: [...s.lines, l], coupon: null };
        }),
      setQty: (id, qty) => set((s) => ({ lines: s.lines.map((x) => x.variantId === id ? { ...x, qty: Math.max(1, Math.min(qty, x.maxStock)) } : x), coupon: null })),
      remove: (id) => set((s) => ({ lines: s.lines.filter((x) => x.variantId !== id), coupon: null })),
      setCoupon: (coupon) => set({ coupon }),
      clear: () => set({ lines: [], coupon: null }),
      subtotal: () => get().lines.reduce((t, l) => t + l.price * l.qty, 0),
      count: () => get().lines.reduce((t, l) => t + l.qty, 0),
    }),
    { name: "cart-v1" }
  )
);
