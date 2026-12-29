"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, Heart } from "lucide-react";
import {
  CATEGORY_LABELS,
  Product,
  ProductCategory,
} from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { useShop } from "@/context/ShopContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function CatalogClient({
  products,
  initialCategory,
  initialFavoritesOnly = false,
}: {
  products: Product[];
  initialCategory?: string;
  initialFavoritesOnly?: boolean;
}) {
  const { wishlist } = useShop();
  const [liveProducts, setLiveProducts] = useState<Product[]>(products);
  const [category, setCategory] = useState<"all" | ProductCategory>(
    initialCategory &&
      ["skateboards", "gorros", "completos", "accesorios"].includes(
        initialCategory
      )
      ? (initialCategory as ProductCategory)
      : "all"
  );
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"featured" | "price_asc" | "price_desc">(
    "featured"
  );
  const [onlyFavs, setOnlyFavs] = useState(initialFavoritesOnly);

  const refreshLiveProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (res.ok) {
        const d = (await res.json()) as { products?: Product[] };
        if (d.products) setLiveProducts(d.products);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setLiveProducts(products);
  }, [products]);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      ? supabase
          .channel("storefront-catalog-products")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "products" },
            () => {
              void refreshLiveProducts();
            }
          )
          .subscribe()
      : null;

    const onVisible = () => {
      if (document.visibilityState === "visible") void refreshLiveProducts();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      if (channel && supabase) void supabase.removeChannel(channel);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refreshLiveProducts]);

  const filtered = useMemo(() => {
    return liveProducts
      .filter((p) => {
        if (onlyFavs && !wishlist.includes(p.id)) return false;
        if (category !== "all" && p.category !== category) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            p.name.toLowerCase().includes(q) ||
            p.subtitle.toLowerCase().includes(q) ||
            p.description.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .toSorted((a, b) => {
        if (sortBy === "price_asc") return a.price_eur - b.price_eur;
        if (sortBy === "price_desc") return b.price_eur - a.price_eur;
        return Number(b.featured) - Number(a.featured);
      });
  }, [liveProducts, category, query, sortBy, onlyFavs, wishlist]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-slate-200">
        {/* Category Buttons with Sliding Active Pill */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`relative px-4 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-colors ${
              category === "all"
                ? "text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {category === "all" ? (
              <motion.span
                layoutId="catalog-category-pill"
                transition={{ type: "spring", stiffness: 430, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#181F26]"
              />
            ) : null}
            <span className="relative z-10">Todos ({liveProducts.length})</span>
          </button>
          {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`relative px-4 py-2 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-colors ${
                  active
                    ? "text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="catalog-category-pill"
                    transition={{ type: "spring", stiffness: 430, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-brand-blue"
                  />
                ) : null}
                <span className="relative z-10">{CATEGORY_LABELS[cat]}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setOnlyFavs((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
              onlyFavs
                ? "bg-rose-50 border-rose-300 text-rose-600"
                : "bg-white border-slate-200 text-slate-600 hover:border-slate-300"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${onlyFavs ? "fill-rose-500" : ""}`} />
            Favoritos
          </button>
        </div>

        {/* Search & Price Sort */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar tabla, gorro, medida..."
              className="w-full sm:w-64 pl-10 pr-4 py-2.5 rounded-full border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-brand-blue"
            />
          </div>

          <div className="relative inline-flex items-center">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "featured" | "price_asc" | "price_desc"
                )
              }
              className="pl-9 pr-5 py-2.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:border-brand-blue"
            >
              <option value="featured">Destacados</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-display font-bold text-base uppercase text-slate-700">
            No encontramos productos con esos filtros
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory("all");
              setQuery("");
              setOnlyFavs(false);
            }}
            className="mt-4 px-6 py-2.5 rounded-full bg-brand-mint text-[#0F172A] text-xs font-display font-extrabold uppercase tracking-wider"
          >
            Ver todo el catálogo
          </button>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${category}-${sortBy}-${onlyFavs}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          >
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
