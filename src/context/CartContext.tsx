"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getProductVariants } from "@/lib/variants";
import {
  COMBO_THUMBNAIL,
  type ComboComponentInput,
  isComboProductId,
} from "@/lib/combos";
import type { Product } from "@/types";

export interface CartVariantInfo {
  label: string;
  price: number;
  regularPrice: number;
  unitValue: number;
  unitType: "weight" | "volume" | "pack";
}

export interface CartItem {
  id: number;
  cartKey: string;
  name: string;
  price: number;
  regular_price: number;
  thumbnail: string;
  category: string;
  quantity: number;
  variantLabel?: string;
  unitValue?: number;
  unitType?: "weight" | "volume" | "pack";
  comboItems?: ComboComponentInput[];
}

export type DeliveryArea = "inside_dhaka" | "outside_dhaka";

export interface PlacedOrder {
  orderId: string;
  createdAt: string;
  customerName: string;
  phone: string;
  address: string;
  note: string;
  deliveryArea: DeliveryArea;
  deliveryCharge: number;
  subtotal: number;
  couponCode?: string;
  discountAmount?: number;
  total: number;
  items: CartItem[];
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isDrawerOpen: boolean;
  isHydrated: boolean;
  lastAddedAt: number;
  lastOrder: PlacedOrder | null;
  addItem: (
    product: Product,
    quantity?: number,
    openDrawer?: boolean,
    variant?: CartVariantInfo,
    comboItems?: ComboComponentInput[]
  ) => void;
  updateQuantity: (cartKeyOrId: string | number, quantity: number) => void;
  removeItem: (cartKeyOrId: string | number) => void;
  clearCart: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  saveOrder: (order: PlacedOrder) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "naturique_cart_v1";
const ORDER_STORAGE_KEY = "naturique_last_order_v1";

function matchKey(item: CartItem, cartKeyOrId: string | number): boolean {
  if (typeof cartKeyOrId === "string") {
    return item.cartKey === cartKeyOrId;
  }
  return item.id === cartKeyOrId;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [lastOrder, setLastOrder] = useState<PlacedOrder | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [lastAddedAt, setLastAddedAt] = useState(0);

  useEffect(() => {
    try {
      const rawCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        const parsed = JSON.parse(rawCart);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map((item) => {
            const isCombo = Number(item.id) >= 9000 || isComboProductId(Number(item.id));
            return {
              ...item,
              thumbnail: isCombo ? COMBO_THUMBNAIL : item.thumbnail,
              variantLabel: isCombo ? undefined : item.variantLabel,
              unitValue: isCombo ? undefined : item.unitValue,
              unitType: isCombo ? undefined : item.unitType,
              cartKey: item.cartKey || `${item.id}-${isCombo ? "combo" : item.variantLabel || "std"}`,
            };
          });
          setItems(normalized);
        }
      }
      const rawOrder = window.localStorage.getItem(ORDER_STORAGE_KEY);
      if (rawOrder) {
        setLastOrder(JSON.parse(rawOrder) as PlacedOrder);
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage write errors
    }
  }, [items, isHydrated]);

  const addItem = useCallback(
    (
      product: Product,
      quantity = 1,
      shouldOpenDrawer = false,
      variant?: CartVariantInfo,
      comboItems?: ComboComponentInput[]
    ) => {
      const safeQty = Math.max(1, Math.floor(quantity));
      const isCombo = product.id >= 9000 || isComboProductId(product.id);
      const resolvedVariant: CartVariantInfo | undefined = isCombo
        ? undefined
        : variant ?? getProductVariants(product)[0];
      const variantLabel = resolvedVariant?.label || "";
      const comboSignature =
        comboItems && comboItems.length > 0
          ? comboItems
              .slice()
              .sort((a, b) => a.productId - b.productId)
              .map((c) => `${c.productId}x${c.quantity}`)
              .join("_")
          : "";
      const cartKey = comboSignature
        ? `${product.id}-combo-${comboSignature}`
        : isCombo
        ? `${product.id}-combo`
        : `${product.id}-${variantLabel || "std"}`;
      const unitPrice = resolvedVariant?.price ?? product.price;
      const regularPrice =
        resolvedVariant?.regularPrice ?? product.regular_price;

      setItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.cartKey === cartKey);
        if (existingIndex >= 0) {
          const next = [...prev];
          next[existingIndex] = {
            ...next[existingIndex],
            quantity: next[existingIndex].quantity + safeQty,
          };
          return next;
        }
        return [
          ...prev,
          {
            id: product.id,
            cartKey,
            name: product.name,
            price: unitPrice,
            regular_price: regularPrice,
            thumbnail: isCombo ? COMBO_THUMBNAIL : product.thumbnail,
            category: product.categories[0] || "",
            quantity: safeQty,
            variantLabel: resolvedVariant?.label,
            unitValue: resolvedVariant?.unitValue,
            unitType: resolvedVariant?.unitType,
            comboItems,
          },
        ];
      });
      setLastAddedAt(Date.now());
      if (shouldOpenDrawer) {
        setIsDrawerOpen(true);
      }
    },
    []
  );

  const updateQuantity = useCallback(
    (cartKeyOrId: string | number, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((item) => !matchKey(item, cartKeyOrId)));
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          matchKey(item, cartKeyOrId)
            ? { ...item, quantity: Math.floor(quantity) }
            : item
        )
      );
    },
    []
  );

  const removeItem = useCallback((cartKeyOrId: string | number) => {
    setItems((prev) => prev.filter((item) => !matchKey(item, cartKeyOrId)));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const saveOrder = useCallback((order: PlacedOrder) => {
    setLastOrder(order);
    try {
      window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        subtotal,
        isDrawerOpen,
        isHydrated,
        lastAddedAt,
        lastOrder,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        saveOrder,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
