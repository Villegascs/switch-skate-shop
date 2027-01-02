"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Heart,
  Menu,
  Package,
  ShoppingBag,
  User,
  X,
  LogOut,
} from "lucide-react";
import { useShop } from "@/context/ShopContext";
import { SwitchLogo } from "./SwitchLogo";

export function Navbar({ variant: _variant }: { variant?: "hero" | "solid" }) {
  const pathname = usePathname();
  const {
    cartCount,
    wishlist,
    user,
    openFullScreenOrder,
    openAuthModal,
    logout,
  } = useShop();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overLightBg, setOverLightBg] = useState(false);

  useEffect(() => {
    function checkScrollContrast() {
      if (pathname.startsWith("/admin")) {
        setOverLightBg(true);
        return;
      }
      const threshold =
        pathname === "/"
          ? 440
          : pathname.startsWith("/sobre-nosotros")
          ? 290
          : 210;
      setOverLightBg(window.scrollY > threshold);
    }

    checkScrollContrast();
    window.addEventListener("scroll", checkScrollContrast, { passive: true });
    return () => window.removeEventListener("scroll", checkScrollContrast);
  }, [pathname]);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  const navLinks = [
    { href: "/", label: "Inicio" },
    { href: "/productos", label: "Productos" },
    { href: "/sobre-nosotros", label: "Sobre nosotros" },
    { href: "/contacto", label: "Contacto" },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 w-full z-40 bg-transparent transition-colors duration-300 ${
        overLightBg ? "text-[#111111]" : "text-white"
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-20 flex items-center justify-between gap-4 bg-transparent">
        {/* Official Switch Skate Shop Bilbao Circular Logo + Wordmark */}
        <Link href="/" className="flex items-center gap-3 group">
          <SwitchLogo
            className="w-11 h-11 sm:w-12 sm:h-12 group-hover:scale-105 transition-transform"
            ringClassName={
              overLightBg
                ? "border border-black/25"
                : "border-2 border-white/80"
            }
          />
          <div className="leading-none">
            <span className="block font-display font-black text-sm sm:text-base tracking-wider uppercase">
              SWITCH
            </span>
            <span
              className={`block text-[10px] tracking-[0.22em] uppercase font-semibold transition-colors mt-0.5 ${
                overLightBg ? "text-neutral-500" : "text-white/75"
              }`}
            >
              SKATE SHOP · BILBAO
            </span>
          </div>
        </Link>

        {/* Independent Href Subpages in Header (Transparent with Monochrome Active Pill) */}
        <nav className="hidden md:flex items-center gap-2 px-2 py-1.5 rounded-full bg-transparent">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-4 py-1.5 rounded-full text-xs uppercase tracking-[0.14em] font-bold transition-colors ${
                  active
                    ? overLightBg
                      ? "text-white"
                      : "text-[#111111]"
                    : overLightBg
                    ? "text-[#111111]/75 hover:text-[#111111]"
                    : "text-white/85 hover:text-white"
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className={`absolute inset-0 rounded-full shadow-sm -z-10 ${
                      overLightBg ? "bg-[#111111]" : "bg-white"
                    }`}
                  />
                ) : null}
                <span className="relative z-10">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Cart / Terminar Pedido / Wishlist / User */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.96 }}
            type="button"
            onClick={openFullScreenOrder}
            className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full border transition-all text-xs font-bold uppercase tracking-wider bg-transparent ${
              overLightBg
                ? "border-neutral-300 hover:border-[#111111] text-[#111111]"
                : "border-white/30 hover:border-white/60 text-white"
            }`}
            aria-label="Abrir pedido a pantalla completa"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">
              {cartCount > 0 ? "Terminar pedido" : "Carrito"}
            </span>
            <motion.span
              key={cartCount}
              initial={{ scale: 0.7 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 24 }}
              className={`inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-black ${
                overLightBg
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111]"
              }`}
            >
              {cartCount}
            </motion.span>
          </motion.button>

          {/* Wishlist indicator */}
          <Link
            href="/productos?favoritos=1"
            className={`relative p-2 rounded-full transition-colors hover:scale-105 active:scale-95 ${
              overLightBg ? "hover:bg-black/5" : "hover:bg-white/15"
            }`}
            title="Favoritos"
          >
            <Heart className="w-4 h-4" />
            {wishlist.length > 0 ? (
              <motion.span
                key={wishlist.length}
                initial={{ scale: 0.6 }}
                animate={{ scale: 1 }}
                className={`absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full text-[10px] font-black flex items-center justify-center ${
                  overLightBg
                    ? "bg-[#111111] text-white"
                    : "bg-white text-[#111111]"
                }`}
              >
                {wishlist.length}
              </motion.span>
            ) : null}
          </Link>

          {/* Login / Account */}
          {user ? (
            <div
              className={`hidden sm:flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full border bg-transparent ${
                overLightBg ? "border-neutral-300" : "border-white/30"
              }`}
            >
              <Link
                href="/mis-pedidos"
                className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full transition-colors ${
                  overLightBg
                    ? "hover:bg-black/5 text-[#111111]"
                    : "hover:bg-white/15 text-white"
                }`}
                title="Mis pedidos y seguimiento"
              >
                <Package className="w-3.5 h-3.5" />
                <span className="truncate max-w-[110px]">{user.full_name}</span>
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className={`p-1.5 rounded-full ${
                  overLightBg
                    ? "hover:bg-black/5 text-neutral-600 hover:text-black"
                    : "hover:bg-white/15 text-white/80 hover:text-white"
                }`}
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              type="button"
              onClick={openAuthModal}
              aria-label="Perfil de usuario"
              title="Cuenta"
              className={`p-2 rounded-full transition-colors ${
                overLightBg ? "hover:bg-black/5" : "hover:bg-white/15"
              }`}
            >
              <User className="w-4 h-4" />
            </motion.button>
          )}

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`md:hidden p-2 rounded-full ${
              overLightBg ? "hover:bg-black/5" : "hover:bg-white/15"
            }`}
            aria-label="Menú"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Dropdown */}
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="md:hidden bg-[#0D0D0D]/95 backdrop-blur-md text-white border-t border-white/15 px-6 py-5 space-y-3 overflow-hidden"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block py-2 text-sm font-display font-bold uppercase tracking-wider text-white hover:text-neutral-300"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-white/15 space-y-2">
              {user ? (
                <>
                  <Link
                    href="/mis-pedidos"
                    onClick={() => setMobileOpen(false)}
                    className="block py-1.5 text-sm font-display font-bold uppercase tracking-wider text-white underline"
                  >
                    Mis pedidos y seguimiento
                  </Link>
                  <div className="flex items-center justify-between w-full">
                    <span className="text-xs text-white/80">
                      Sesión: <strong>{user.email}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                        setMobileOpen(false);
                      }}
                      className="text-xs font-bold text-rose-300 uppercase"
                    >
                      Salir
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal();
                  }}
                  className="text-xs font-bold uppercase tracking-wider text-[#111111] bg-white px-4 py-2 rounded-full"
                >
                  Iniciar sesión / Google
                </button>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
