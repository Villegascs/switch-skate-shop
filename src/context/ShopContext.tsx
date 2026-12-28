"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AuthUser, CartItem, Product } from "@/lib/types";

interface ShopContextValue {
  cart: CartItem[];
  wishlist: string[];
  user: AuthUser | null;
  supabaseEnabled: boolean;
  isCheckoutOpen: boolean;
  isAuthModalOpen: boolean;
  cartCount: number;
  subtotalEur: number;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  openFullScreenOrder: () => void;
  closeFullScreenOrder: () => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  setUser: (user: AuthUser | null) => void;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const ShopContext = createContext<ShopContextValue | null>(null);

const CART_STORAGE_KEY = "switch_skate_cart_v1";
const WISHLIST_STORAGE_KEY = "switch_skate_wishlist_v1";

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [supabaseEnabled, setSupabaseEnabled] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth");
      if (res.ok) {
        const data = (await res.json()) as {
          user: AuthUser | null;
          supabaseEnabled: boolean;
        };
        setUser(data.user);
        setSupabaseEnabled(Boolean(data.supabaseEnabled));
      }
    } catch {
      // ignore network error
    }
  }, []);

  useEffect(() => {
    try {
      const rawCart = localStorage.getItem(CART_STORAGE_KEY);
      if (rawCart) {
        setCart(JSON.parse(rawCart));
      }
      const rawWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (rawWish) {
        setWishlist(JSON.parse(rawWish));
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
    void refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist, hydrated]);

  const addToCart = useCallback((product: Product, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: Math.min(product.stock || 99, item.quantity + quantity),
              }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.product.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(item.product.stock || 99, quantity) }
          : item
      )
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setUser(null);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, item) => acc + item.quantity, 0),
    [cart]
  );

  const subtotalEur = useMemo(
    () =>
      Number(
        cart
          .reduce(
            (acc, item) => acc + item.product.price_eur * item.quantity,
            0
          )
          .toFixed(2)
      ),
    [cart]
  );

  const value = useMemo<ShopContextValue>(
    () => ({
      cart,
      wishlist,
      user,
      supabaseEnabled,
      isCheckoutOpen,
      isAuthModalOpen,
      cartCount,
      subtotalEur,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      openFullScreenOrder: () => setIsCheckoutOpen(true),
      closeFullScreenOrder: () => setIsCheckoutOpen(false),
      openAuthModal: () => setIsAuthModalOpen(true),
      closeAuthModal: () => setIsAuthModalOpen(false),
      setUser,
      refreshUser,
      logout,
    }),
    [
      cart,
      wishlist,
      user,
      supabaseEnabled,
      isCheckoutOpen,
      isAuthModalOpen,
      cartCount,
      subtotalEur,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      refreshUser,
      logout,
    ]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) {
    throw new Error("useShop must be used within ShopProvider");
  }
  return ctx;
}
