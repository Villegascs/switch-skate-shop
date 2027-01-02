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
      className="group relative bg-white border border-neutral-200 hover:border-[#111111] transition-all flex flex-col h-full p-5"
    >
      {/* 1. Fixed-Height Top Row: Stock / Promo badge + Wishlist Heart */}
      <div className="h-8 shrink-0 flex items-center justify-between z-10">
        <div>
          {outOfStock ? (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-neutral-200 text-neutral-700">
              Agotado
            </span>
          ) : product.compare_at_eur &&
            product.compare_at_eur > product.price_eur ? (
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#111111] text-white">
              Oferta
            </span>
          ) : product.stock <= 5 ? (
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-neutral-100 border border-neutral-300 text-neutral-800">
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
              ? "text-[#111111] bg-neutral-100"
              : "text-neutral-400 hover:text-[#111111] hover:bg-neutral-100"
          }`}
        >
          <Heart className={`w-4 h-4 ${isFav ? "fill-[#111111]" : ""}`} />
        </button>
      </div>

      {/* 2. Fixed-Height Center Visual */}
      <div className="my-2 h-64 shrink-0">
        <SkateProductVisual
          product={product}
          externalHover={cardHovered}
          interactive
          className="w-full h-64"
        />
      </div>

      {/* 3. Uniform Bottom Info Block */}
      <div className="pt-3.5 border-t border-neutral-100 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2.5 min-h-[2.4rem]">
          <h3
            title={product.name}
            className="font-display font-extrabold text-xs sm:text-[13px] uppercase tracking-tight text-[#111111] leading-[1.3] line-clamp-2"
          >
            {product.name}
          </h3>
          <div className="text-right shrink-0">
            <span className="block font-display font-extrabold text-xs sm:text-sm text-[#111111] leading-[1.3]">
              {formatEur(product.price_eur)}
            </span>
            {product.compare_at_eur ? (
              <span className="block text-[10px] text-neutral-400 line-through">
                {formatEur(product.compare_at_eur)}
              </span>
            ) : null}
          </div>
        </div>

        <p
          title={product.subtitle}
          className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 mt-1 truncate h-4"
        >
          {product.subtitle}
        </p>

        <div className="mt-auto pt-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-400">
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
                        ? "bg-[#111111]"
                        : "bg-neutral-200 border border-neutral-300"
                    }`}
                  />
                ))}
              </div>
            </div>

            <span className="text-[10px] text-neutral-400 font-medium">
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
                  ? "bg-neutral-100 text-neutral-400 cursor-not-allowed"
                  : justAdded
                  ? "bg-[#111111] text-white"
                  : "bg-neutral-100 hover:bg-[#111111] text-[#111111] hover:text-white"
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
                  className="py-2.5 px-3.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-white text-[11px] font-display font-extrabold uppercase tracking-wider inline-flex items-center gap-1 shadow-sm"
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
