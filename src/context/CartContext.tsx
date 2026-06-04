import { createContext, useCallback, useContext, useMemo, useState } from "react";

import { CartItem } from "../model/CartItem";
import { Coupon, findCoupon } from "../model/Coupon";
import { getProductUuid, Product } from "../model/Product";

interface CartContextValue {
  items: CartItem[];
  appliedCoupon: Coupon | null;
  itemCount: number;
  subtotal: number;
  discount: number;
  total: number;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  applyCoupon: (code: string) => { success: boolean; message: string };
  removeCoupon: () => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function calculateDiscount(subtotal: number, coupon: Coupon | null): number {
  if (!coupon || subtotal <= 0) return 0;

  if (coupon.minOrder && subtotal < coupon.minOrder) return 0;

  if (coupon.type === "percent") {
    return (subtotal * coupon.value) / 100;
  }

  return Math.min(coupon.value, subtotal);
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  const addItem = useCallback((product: Product, quantity = 1) => {
    const productUuid = getProductUuid(product);
    if (!productUuid) return;

    setItems((prev) => {
      const existing = prev.find(
        (item) => getProductUuid(item.product) === productUuid,
      );

      if (existing) {
        return prev.map((item) =>
          getProductUuid(item.product) === productUuid
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      }

      return [...prev, { product, quantity }];
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) =>
      prev.filter((item) => getProductUuid(item.product) !== productId),
    );
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) =>
        prev.filter((item) => getProductUuid(item.product) !== productId),
      );
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        getProductUuid(item.product) === productId
          ? { ...item, quantity }
          : item,
      ),
    );
  }, []);

  const applyCoupon = useCallback(
    (code: string): { success: boolean; message: string } => {
      const coupon = findCoupon(code);

      if (!coupon) {
        return { success: false, message: "Cupom inválido ou expirado." };
      }

      const currentSubtotal = items.reduce(
        (sum, item) => sum + Number(item.product.price) * item.quantity,
        0,
      );

      if (coupon.minOrder && currentSubtotal < coupon.minOrder) {
        return {
          success: false,
          message: `Pedido mínimo de R$ ${coupon.minOrder.toFixed(2).replace(".", ",")} para este cupom.`,
        };
      }

      setAppliedCoupon(coupon);
      return {
        success: true,
        message: `Cupom "${coupon.code}" aplicado com sucesso!`,
      };
    },
    [items],
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
  }, []);

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.product.price) * item.quantity,
        0,
      ),
    [items],
  );

  const discount = useMemo(
    () => calculateDiscount(subtotal, appliedCoupon),
    [subtotal, appliedCoupon],
  );

  const total = useMemo(
    () => Math.max(subtotal - discount, 0),
    [subtotal, discount],
  );

  const itemCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      appliedCoupon,
      itemCount,
      subtotal,
      discount,
      total,
      addItem,
      removeItem,
      updateQuantity,
      applyCoupon,
      removeCoupon,
      clearCart,
    }),
    [
      items,
      appliedCoupon,
      itemCount,
      subtotal,
      discount,
      total,
      addItem,
      removeItem,
      updateQuantity,
      applyCoupon,
      removeCoupon,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart deve ser usado dentro de CartProvider");
  }

  return context;
}
