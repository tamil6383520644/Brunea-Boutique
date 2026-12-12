import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "./AuthContext";
import { cartApi, mediaUrl, validateCoupon } from "../services/api";
import { isItemId } from "../utils/product";

const CartContext = createContext();
export const useCart = () => useContext(CartContext);

// Guests keep their cart in the browser; it moves to their account when they sign in.
const STORAGE_KEY = "boutique-cart";
const GUEST_COUPON_KEY = "boutique-cart-coupon";

const readGuestCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    // Drop lines from the old mock catalogue.
    return Array.isArray(saved) ? saved.filter((l) => isItemId(l.itemId)) : [];
  } catch {
    return [];
  }
};

const readGuestCoupon = () => {
  try {
    return JSON.parse(localStorage.getItem(GUEST_COUPON_KEY) || "null");
  } catch {
    return null;
  }
};

const writeStorage = (key, value) => {
  try {
    if (value == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
};

// Server cart line -> the line shape the pages use.
const fromServerLine = (l) => ({
  lineId: l._id,
  itemId: l.item?._id ?? null,
  name: l.item?.title_name ?? "Item no longer available",
  image: mediaUrl(l.item?.image),
  price: l.item?.selling_price ?? 0,
  mrp: l.item?.mrp ?? 0,
  color: l.color,
  size: l.size,
  qty: l.qty,
  lineTotal: l.line_total ?? 0,
  unavailable: !!l.unavailable,
  inStock: l.unavailable ? false : l.in_stock,
  availableStock: l.available_stock ?? null,
  priceChanged: !!l.price_changed,
  priceAtAdd: l.price_at_add,
});

const guestLineId = (itemId, color, size) => `${itemId}-${color || ""}-${size || ""}`;

export const CartProvider = ({ children }) => {
  const { token, expireSession } = useAuth();
  const [guestLines, setGuestLines] = useState(readGuestCart);
  const [guestCoupon, setGuestCoupon] = useState(readGuestCoupon); // { code, discount }
  const [server, setServer] = useState(null); // { lines, summary }
  const [loading, setLoading] = useState(false);
  const mergedFor = useRef(null);

  useEffect(() => writeStorage(STORAGE_KEY, guestLines), [guestLines]);
  useEffect(() => writeStorage(GUEST_COUPON_KEY, guestCoupon), [guestCoupon]);

  const applyServerCart = useCallback((cart) => {
    setServer({ lines: cart.items.map(fromServerLine), summary: cart.summary });
    return cart;
  }, []);

  // Runs a cart request; a rejected token ends the session.
  const call = useCallback(
    async (fn) => {
      try {
        return applyServerCart(await fn());
      } catch (error) {
        if (error.status === 401) expireSession();
        throw error;
      }
    },
    [applyServerCart, expireSession]
  );

  const refresh = useCallback(() => (token ? call(() => cartApi.get(token)) : Promise.resolve()), [token, call]);

  // On sign-in: move the guest cart into the account, then load it. On sign-out: back to the guest cart.
  useEffect(() => {
    if (!token) {
      setServer(null);
      mergedFor.current = null;
      return;
    }
    if (mergedFor.current === token) return;
    mergedFor.current = token;

    const pending = readGuestCart();
    const coupon = readGuestCoupon();
    setLoading(true);
    (async () => {
      let failed = 0;
      for (const line of pending) {
        try {
          await cartApi.add(token, line);
        } catch {
          failed += 1;
        }
      }
      if (coupon?.code) {
        await cartApi
          .applyCoupon(token, coupon.code)
          .catch((e) => toast.warn(`Coupon ${coupon.code} could not be applied: ${e.message}`));
      }
      if (pending.length) {
        setGuestLines([]);
        setGuestCoupon(null);
        const moved = pending.length - failed;
        if (moved) toast.info(`${moved} item${moved > 1 ? "s" : ""} from your visit added to your cart`);
        if (failed) toast.warn(`${failed} item${failed > 1 ? "s" : ""} could not be added (sold out or unavailable)`);
      }
      await refresh().catch(() => {});
      setLoading(false);
    })();
  }, [token, refresh]);

  const addToCart = async (product, { size, color, qty = 1 } = {}) => {
    if (token) {
      try {
        await call(() => cartApi.add(token, { itemId: product.id, color, size, qty }));
        toast.success(`${product.name} added to cart`);
        return true;
      } catch (error) {
        toast.error(error.message);
        return false;
      }
    }
    const lineId = guestLineId(product.id, color, size);
    setGuestLines((lines) => {
      const existing = lines.find((l) => l.lineId === lineId);
      if (existing) return lines.map((l) => (l.lineId === lineId ? { ...l, qty: l.qty + qty } : l));
      const variant = product.variants?.find((v) => v.color === color);
      return [
        ...lines,
        {
          lineId,
          itemId: product.id,
          name: product.name,
          image: variant?.images?.[0] || product.images?.[0] || null,
          price: product.sellingPrice ?? product.discountPrice ?? product.price,
          mrp: product.price,
          color,
          size,
          qty,
        },
      ];
    });
    setGuestCoupon((c) => (c ? { ...c, stale: true } : c));
    toast.success(`${product.name} added to cart`);
    return true;
  };

  const removeFromCart = async (lineId) => {
    if (token) {
      try {
        await call(() => cartApi.remove(token, lineId));
        toast.info("Item removed from cart");
      } catch (error) {
        toast.error(error.message);
      }
      return;
    }
    setGuestLines((lines) => lines.filter((l) => l.lineId !== lineId));
    setGuestCoupon((c) => (c ? { ...c, stale: true } : c));
    toast.info("Item removed from cart");
  };

  const updateQty = async (lineId, qty) => {
    if (qty < 1) return;
    if (token) {
      try {
        await call(() => cartApi.update(token, lineId, { qty }));
      } catch (error) {
        toast.error(error.message);
      }
      return;
    }
    setGuestLines((lines) => lines.map((l) => (l.lineId === lineId ? { ...l, qty } : l)));
    setGuestCoupon((c) => (c ? { ...c, stale: true } : c));
  };

  const applyCoupon = async (code) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return false;
    try {
      if (token) {
        const cart = await call(() => cartApi.applyCoupon(token, clean));
        toast.success(`Coupon ${clean} applied — you save ₹${cart.summary.coupon_discount.toLocaleString("en-IN")}`);
      } else {
        const result = await validateCoupon(
          clean,
          guestLines.map((l) => ({ item_id: l.itemId, qty: l.qty }))
        );
        setGuestCoupon({ code: result.code, discount: result.discount });
        toast.success(`Coupon ${result.code} applied — you save ₹${result.discount.toLocaleString("en-IN")}`);
      }
      return true;
    } catch (error) {
      toast.error(error.message);
      return false;
    }
  };

  const removeCoupon = async () => {
    if (token) {
      try {
        await call(() => cartApi.removeCoupon(token));
      } catch (error) {
        toast.error(error.message);
      }
    } else {
      setGuestCoupon(null);
    }
  };

  // Guest coupon previews are re-checked whenever the cart changes.
  useEffect(() => {
    if (token || !guestCoupon?.stale) return;
    if (!guestLines.length) {
      setGuestCoupon(null);
      return;
    }
    validateCoupon(guestCoupon.code, guestLines.map((l) => ({ item_id: l.itemId, qty: l.qty })))
      .then((r) => setGuestCoupon({ code: r.code, discount: r.discount }))
      .catch((e) => setGuestCoupon({ code: guestCoupon.code, discount: 0, error: e.message }));
  }, [token, guestLines, guestCoupon]);

  /** After an order is placed the backend empties the cart; reload it. */
  const clearCart = () => (token ? refresh().catch(() => {}) : (setGuestLines([]), setGuestCoupon(null)));

  const cart = token ? server?.lines ?? [] : guestLines.map((l) => ({ ...l, lineTotal: l.price * l.qty, inStock: true }));

  const summary = useMemo(() => {
    if (token) {
      const s = server?.summary;
      return {
        count: s?.items_count ?? 0,
        subtotal: s?.items_subtotal ?? 0,
        couponCode: s?.coupon_code ?? null,
        couponDiscount: s?.coupon_discount ?? 0,
        couponError: s?.coupon_error ?? null,
        shipping: s?.shipping_fee ?? 0,
        total: s?.total ?? 0,
        shippingKnown: true,
      };
    }
    const subtotal = guestLines.reduce((sum, l) => sum + l.price * l.qty, 0);
    const discount = guestCoupon?.discount ?? 0;
    return {
      count: guestLines.reduce((n, l) => n + l.qty, 0),
      subtotal,
      couponCode: guestCoupon?.code ?? null,
      couponDiscount: discount,
      couponError: guestCoupon?.error ?? null,
      shipping: 0,
      total: subtotal - discount,
      shippingKnown: false,
    };
  }, [token, server, guestLines, guestCoupon]);

  return (
    <CartContext.Provider
      value={{
        cart,
        summary,
        loading,
        addToCart,
        removeFromCart,
        updateQty,
        applyCoupon,
        removeCoupon,
        refresh,
        clearCart,
        cartCount: summary.count,
        cartSubtotal: summary.subtotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
