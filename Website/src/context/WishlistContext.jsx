import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "./AuthContext";
import { wishlistApi } from "../services/api";
import { isItemId, toProduct } from "../utils/product";

const WishlistContext = createContext();
export const useWishlist = () => useContext(WishlistContext);

// Guests keep their wishlist in the browser; it moves to their account when they sign in.
const STORAGE_KEY = "boutique-wishlist";

const readGuestWishlist = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((p) => isItemId(p.id)) : [];
  } catch {
    return [];
  }
};

// Removed/deactivated items drop out of the list.
const fromServer = (entries) => entries.filter((e) => e.item_id && e.item_id.is_active !== false).map((e) => toProduct(e.item_id));

export const WishlistProvider = ({ children }) => {
  const { token, expireSession } = useAuth();
  const [guest, setGuest] = useState(readGuestWishlist);
  const [server, setServer] = useState([]);
  const mergedFor = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(guest));
    } catch {
      /* ignore */
    }
  }, [guest]);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setServer(fromServer(await wishlistApi.list(token)));
    } catch (error) {
      if (error.status === 401) expireSession();
    }
  }, [token, expireSession]);

  useEffect(() => {
    if (!token) {
      setServer([]);
      mergedFor.current = null;
      return;
    }
    if (mergedFor.current === token) return;
    mergedFor.current = token;

    const pending = readGuestWishlist();
    (async () => {
      for (const p of pending) await wishlistApi.add(token, p.id, p.colors?.[0]).catch(() => {});
      if (pending.length) setGuest([]);
      await load();
    })();
  }, [token, load]);

  const wishlist = token ? server : guest;
  const isWishlisted = (id) => wishlist.some((p) => p.id === id);

  const toggleWishlist = async (product) => {
    const exists = isWishlisted(product.id);
    if (!token) {
      setGuest((prev) => (exists ? prev.filter((p) => p.id !== product.id) : [...prev, product]));
      if (exists) toast.info(`${product.name} removed from wishlist`);
      else toast.success(`${product.name} added to wishlist`);
      return;
    }
    // Optimistic update, rolled back if the request fails.
    setServer((prev) => (exists ? prev.filter((p) => p.id !== product.id) : [product, ...prev]));
    try {
      if (exists) {
        await wishlistApi.remove(token, product.id);
        toast.info(`${product.name} removed from wishlist`);
      } else {
        await wishlistApi.add(token, product.id, product.colors?.[0]);
        toast.success(`${product.name} added to wishlist`);
      }
    } catch (error) {
      toast.error(error.message);
      load();
    }
  };

  const removeFromWishlist = async (id) => {
    if (!token) {
      setGuest((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    setServer((prev) => prev.filter((p) => p.id !== id));
    await wishlistApi.remove(token, id).catch(() => load());
  };

  return (
    <WishlistContext.Provider
      value={{ wishlist, toggleWishlist, isWishlisted, removeFromWishlist, wishlistCount: wishlist.length }}
    >
      {children}
    </WishlistContext.Provider>
  );
};
