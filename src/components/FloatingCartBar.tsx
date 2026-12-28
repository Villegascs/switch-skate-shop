"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/context/ShopContext";
import { formatEur } from "@/lib/types";

export function FloatingCartBar() {
  const pathname = usePathname();
  const { cartCount, subtotalEur, isCheckoutOpen, openFullScreenOrder } =
    useShop();

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <AnimatePresence>
      {cartCount > 0 && !isCheckoutOpen ? (
        <motion.div
          initial={{ opacity: 0, y: 28, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.92 }}
          transition={{ type: "spring", stiffness: 380, damping: 28 }}
          className="fixed bottom-5 right-5 z-40"
        >
          <motion.button
            whileHover={{ scale: 1.03, y: -2 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={openFullScreenOrder}
            className="group flex items-center gap-3.5 pl-4 pr-5 py-3.5 rounded-full bg-[#181F26] hover:bg-[#134370] text-white shadow-2xl border border-white/15 transition-colors"
          >
            <motion.span
              key={cartCount}
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              className="w-9 h-9 rounded-full bg-brand-mint text-[#0F172A] flex items-center justify-center font-display font-black text-xs"
            >
              {cartCount}
            </motion.span>
            <div className="text-left leading-tight">
              <span className="block font-display font-extrabold text-xs uppercase tracking-wider text-brand-mint">
                Terminar pedido
              </span>
              <span className="block text-xs text-slate-300 font-semibold">
                Subtotal: {formatEur(subtotalEur)}
              </span>
            </div>
            <ShoppingBag className="w-4 h-4 text-white/70 hidden sm:block" />
            <ArrowRight className="w-4 h-4 text-brand-mint group-hover:translate-x-1 transition-transform" />
          </motion.button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
