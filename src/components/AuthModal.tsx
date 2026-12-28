"use client";

import React from "react";
import { X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useShop } from "@/context/ShopContext";
import { AuthFormCard } from "./AuthFormCard";

export function AuthModal() {
  const { isAuthModalOpen, closeAuthModal } = useShop();

  return (
    <AnimatePresence>
      {isAuthModalOpen ? (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeAuthModal();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Cerrar ventana"
              className="absolute -top-3 -right-3 z-10 w-9 h-9 rounded-full bg-[#181F26] text-white flex items-center justify-center shadow-lg hover:bg-slate-800 hover:scale-105"
            >
              <X className="w-4 h-4" />
            </button>
            <AuthFormCard
              title="Bienvenido a Switch Skate"
              subtitle="Recuerda que puedes explorar y armar tu carrito libremente. Tu cuenta solo es obligatoria al momento de pagar."
              onSuccess={() => closeAuthModal()}
            />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
