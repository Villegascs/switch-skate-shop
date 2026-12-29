"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Heart, Plus, ShoppingBag } from "lucide-react";
import { Product, formatEur } from "@/lib/types";
import { SkateProductVisual } from "./SkateProductVisual";
import { useShop } from "@/context/ShopContext";

export function ProductCard({ product }: { product: Product }) {
  const { addToCart, wishlist, toggleWishlist, openFullScreenOrder } = useShop();
  const [justAdded, setJustAdded] = useState(false);
  const [cardHovered, setCardHovered] = useState(false);

  const isFav = wishlist.includes(product.id);
  const outOfStock = product.stock <= 0;

  function handleAdd() {
    if (outOfStock) return;
    addToCart(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1800);
  }

  return (
    <div
      onMouseEnter={() => setCardHovered(true)}
      onMouseLeave={() => setCardHovered(false)}
      className="group relative bg-white border border-[#ECEFF3] hover:border-[#CBD5E1] transition-all flex flex-col h-full p-5"
    >
      {/* 1. Fixed-Height Top Row: Stock / Promo badge + Wishlist Heart */}
      <div className="h-8 shrink-0 flex items-center justify-between z-10">
        <div>
          {outOfStock ? (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
              Agotado
            </span>
          ) : product.compare_at_eur &&
            product.compare_at_eur > product.price_eur ? (
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-brand-mint/20 text-emerald-900">
              Oferta
            </span>
          ) : product.stock <= 5 ? (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
              Últimas {product.stock} uds
            </span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label="Guardar en favoritos"
          className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
            isFav
              ? "text-rose-500 bg-rose-50"
              : "text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? "fill-rose-500" : ""}`} />
        </button>
      </div>

      {/* 2. Fixed-Height Center Visual (Identical top & bottom Y on every card) */}
      <div className="my-2 h-64 shrink-0">
        <SkateProductVisual
          product={product}
          externalHover={cardHovered}
          interactive
          className="w-full h-64"
        />
      </div>

      {/* 3. Uniform Bottom Info Block (Ruler-aligned across all columns) */}
      <div className="pt-3.5 border-t border-slate-100 flex-1 flex flex-col">
        {/* Title + Price Row with locked height */}
        <div className="flex items-start justify-between gap-2.5 min-h-[2.4rem]">
          <h3
            title={product.name}
            className="font-display font-extrabold text-xs sm:text-[13px] uppercase tracking-tight text-[#181F26] leading-[1.3] line-clamp-2"
          >
            {product.name}
          </h3>
          <div className="text-right shrink-0">
            <span className="block font-display font-extrabold text-xs sm:text-sm text-[#181F26] leading-[1.3]">
              {formatEur(product.price_eur)}
            </span>
            {product.compare_at_eur ? (
              <span className="block text-[10px] text-slate-400 line-through">
                {formatEur(product.compare_at_eur)}
              </span>
            ) : null}
          </div>
        </div>

        {/* Single-line Subtitle aligned across all cards */}
        <p
          title={product.subtitle}
          className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mt-1 truncate h-4"
        >
          {product.subtitle}
        </p>

        {/* Bottom-pinned Spec Dots + Stock + Action Button */}
        <div className="mt-auto pt-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                {product.spec_label}
              </span>
              <div
                className="flex items-center gap-1"
                aria-label={`${product.stiffness_level} de 5`}
              >
                {[1, 2, 3, 4, 5].map((dot) => (
                  <span
                    key={dot}
                    className={`w-1.5 h-1.5 rounded-full ${
                      dot <= product.stiffness_level
                        ? "bg-[#181F26]"
                        : "bg-slate-200 border border-slate-300"
                    }`}
                  />
                ))}
              </div>
            </div>

            <span className="text-[10px] text-slate-400 font-medium">
              Stock: {product.stock}
            </span>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <motion.button
              layout
              whileHover={outOfStock ? undefined : { scale: 1.02 }}
              whileTap={outOfStock ? undefined : { scale: 0.96 }}
              type="button"
              disabled={outOfStock}
              onClick={handleAdd}
              className={`flex-1 py-2.5 px-3 rounded-full text-[11px] font-display font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors ${
                outOfStock
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : justAdded
                  ? "bg-[#181F26] text-brand-mint"
                  : "bg-[#F1F5F9] hover:bg-brand-mint text-[#181F26]"
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Añadido
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Al carrito
                </>
              )}
            </motion.button>

            <AnimatePresence>
              {justAdded ? (
                <motion.button
                  initial={{ opacity: 0, scale: 0.82, x: 8 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.82, x: 8 }}
                  transition={{ type: "spring", stiffness: 450, damping: 28 }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={openFullScreenOrder}
                  className="py-2.5 px-3.5 rounded-full bg-brand-mint text-[#0F172A] text-[11px] font-display font-extrabold uppercase tracking-wider inline-flex items-center gap-1 shadow-sm"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Pagar
                </motion.button>
              ) : null}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
