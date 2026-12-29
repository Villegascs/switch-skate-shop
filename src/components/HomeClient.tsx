"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Info, Sparkles, X } from "lucide-react";
import { Product, ProductCategory } from "@/lib/types";
import { ProductCard } from "./ProductCard";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  HeroSkaterFaceBadge,
  PeaceHandsSticker,
  SkaterBeanieSticker,
  SkaterCatSticker,
  SpikySpeechBurst,
} from "./StreetStickers";

const CDN_BASE =
  "https://qlgfkqpysyvfwdymmjjo.supabase.co/storage/v1/object/public/product-images/site";

const LOOKBOOK_ITEMS = [
  {
    id: "lb-street",
    badge: "STREET",
    title: "Asfalto & Escaleras",
    gear: "Tabla Kind Chaos 8.25\" + Ruedas 53mm 99A",
    image: `${CDN_BASE}/lookbook-street.jpg`,
    href: "/productos?categoria=skateboards",
  },
  {
    id: "lb-gorros",
    badge: "GORROS SKATER",
    title: "Fisherman & Dock Beanies",
    gear: "Gorro Fisherman Rib Corto + Hoodie Oversize",
    image: `${CDN_BASE}/lookbook-beanies.jpg`,
    href: "/productos?categoria=gorros",
  },
  {
    id: "lb-bowl",
    badge: "PARK & BOWL",
    title: "Transiciones Rápidas",
    gear: "Tabla This Is Base 8.38\" + Ejes Hollow 144",
    image: `${CDN_BASE}/lookbook-bowl.jpg`,
    href: "/productos?categoria=skateboards",
  },
  {
    id: "lb-cruiser",
    badge: "CRUISER & CREW",
    title: "Golden Hour Sessions",
    gear: "City Surf Cruiser 8.5\" + Deep Blue Beanie",
    image: `${CDN_BASE}/lookbook-cruiser.jpg`,
    href: "/productos?categoria=completos",
  },
];

export function HomeClient({ products }: { products: Product[] }) {
  const [liveProducts, setLiveProducts] = useState<Product[]>(products);
  const [activeFilter, setActiveFilter] = useState<"all" | ProductCategory>("all");
  const [pageIdx, setPageIdx] = useState(0);
  const [activeLookInfo, setActiveLookInfo] = useState<string | null>(null);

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
          .channel("storefront-home-products")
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

  const filteredProducts = useMemo(() => {
    if (activeFilter === "all") return liveProducts;
    return liveProducts.filter((p) => p.category === activeFilter);
  }, [liveProducts, activeFilter]);

  const pageSize = 4;
  const maxPage = Math.max(0, Math.ceil(filteredProducts.length / pageSize) - 1);
  const visibleProducts = filteredProducts.slice(
    pageIdx * pageSize,
    pageIdx * pageSize + pageSize
  );

  function handleFilterChange(cat: "all" | ProductCategory) {
    setActiveFilter(cat);
    setPageIdx(0);
  }

  return (
    <div className="min-h-screen bg-white text-[#181F26]">
      {/* ================================================================ */}
      {/* 1. HERO SECTION (FIEL A LA REFERENCIA VISUAL)                    */}
      {/* ================================================================ */}
      <section className="relative overflow-hidden bg-[#17558E] text-white">
        {/* Background Skater Rail Grind Photography + Blue Atmospheric Overlay */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-85"
          style={{ backgroundImage: `url('${CDN_BASE}/hero-skate.jpg')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#134678]/80 via-[#1B5C98]/55 to-[#0F2C4C]/75" />
        <div className="hero-grain absolute inset-0 pointer-events-none opacity-25" />

        {/* Center Hero Typography & Dual Pill CTAs */}
        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 pt-32 pb-28 sm:pt-40 sm:pb-36 text-center">
          <h1 className="font-display font-black uppercase tracking-tight leading-[1.04] text-3xl sm:text-5xl md:text-6xl lg:text-[66px] drop-shadow-[0_6px_24px_rgba(10,31,56,0.45)]">
            <span className="block">
              TU TABL
              <HeroSkaterFaceBadge className="w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 -mt-2" />
              A —
            </span>
            <span className="block mt-1">TU CARÁCTER</span>
          </h1>

          <p className="max-w-xl mx-auto mt-6 text-xs sm:text-sm md:text-base text-white/90 font-medium leading-relaxed drop-shadow">
            Nuestros skateboards y gorros de skater son el equilibrio entre
            tecnología Resin-7, diseño callejero y control total sobre la lija.
            Elige tu setup ideal o arma el tuyo.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/productos"
              className="px-8 py-3.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-[0.14em] shadow-lg transition-all hover:-translate-y-0.5"
            >
              Catálogo
            </Link>
            <a
              href="#lookbook"
              className="px-8 py-3.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/40 text-white font-display font-bold text-xs uppercase tracking-[0.14em] transition-all"
            >
              Lookbook
            </a>
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* SCROLLING DARK PROMO MARQUEE BAR (COMO EN LA REFERENCIA)         */}
      {/* ================================================================ */}
      <div className="bg-[#181F26] text-white py-3.5 overflow-hidden border-y border-white/10">
        <div className="flex w-max animate-marquee whitespace-nowrap items-center">
          {[0, 1].map((loop) => (
            <div key={loop} className="flex items-center gap-8 px-4">
              <span className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-slate-200">
                10% DTO. EN TU PRIMERA COMPRA CON EL CÓDIGO{" "}
                <strong className="text-brand-mint">NEWSKATER</strong>
              </span>
              <Sparkles className="w-4 h-4 text-white fill-white shrink-0" />
              <span className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-slate-200">
                TABLAS ARCE CANADIENSE 7 LÁMINAS &amp; GORROS FISHERMAN SKATER
              </span>
              <Sparkles className="w-4 h-4 text-white fill-white shrink-0" />
              <span className="text-[11px] font-display font-bold uppercase tracking-[0.14em] text-slate-200">
                PICKUP GRATIS EN TIENDA · DELIVERY LOCAL · ENVÍO NACIONAL{" "}
                <strong className="text-brand-mint">24/48H</strong>
              </span>
              <Sparkles className="w-4 h-4 text-white fill-white shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* ================================================================ */}
      {/* 2. PRODUCTOS DESTACADOS ("POPULARES")                            */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-14 pb-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <h2 className="font-display font-black text-xl sm:text-2xl uppercase tracking-tight text-[#181F26]">
              Populares
            </h2>

            {/* Category Pills with Sliding Active Background */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: "all", label: "Todo" },
                { id: "skateboards", label: "Skateboards" },
                { id: "gorros", label: "Gorros Skater" },
                { id: "completos", label: "Completos" },
                { id: "accesorios", label: "Hardware" },
              ].map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      handleFilterChange(tab.id as "all" | ProductCategory)
                    }
                    className={`relative px-3.5 py-1.5 rounded-full text-[11px] font-display font-bold uppercase tracking-wider transition-colors ${
                      isActive
                        ? "text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="home-category-active-pill"
                        transition={{
                          type: "spring",
                          stiffness: 430,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-[#181F26]"
                      />
                    ) : null}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Left / Right Carousel Arrows matching Reference */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            <Link
              href="/productos"
              className="text-xs font-display font-bold uppercase tracking-wider text-brand-blue hover:underline mr-2"
            >
              Ver todos ({liveProducts.length})
            </Link>
            <button
              type="button"
              disabled={pageIdx === 0}
              onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
              aria-label="Anterior"
              className="w-9 h-9 rounded-full border border-slate-200 hover:border-slate-400 disabled:opacity-35 flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={pageIdx >= maxPage}
              onClick={() => setPageIdx((p) => Math.min(maxPage, p + 1))}
              aria-label="Siguiente"
              className="w-9 h-9 rounded-full border border-slate-200 hover:border-slate-400 disabled:opacity-35 flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4-Column Crisp Bordered Grid with Fluid Tab/Carousel Transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${activeFilter}-${pageIdx}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
          >
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </motion.div>
        </AnimatePresence>
      </section>

      {/* ================================================================ */}
      {/* 3. STATEMENT BANNER ("MENSAJE CON DISEÑO COMO EL DE REFERENCIA") */}
      {/* ================================================================ */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-12">
        <div className="relative rounded-[28px] bg-[#2B689E] text-white px-6 sm:px-14 py-16 sm:py-24 overflow-visible shadow-lg">
          {/* Subtle textured grain inside the blue card */}
          <div className="hero-grain absolute inset-0 rounded-[28px] pointer-events-none opacity-25" />

          {/* Top-Left Spiky Comic Burst Speech Bubble overhanging border */}
          <div className="relative sm:absolute sm:-top-10 sm:-left-4 z-20 mb-4 sm:mb-0 flex justify-center sm:block">
            <SpikySpeechBurst text="¡EL SKATE ES ENERGÍA, LIBERTAD Y ACTITUD!" />
          </div>

          {/* Top-Right Cartoon Cat on Skateboard Sticker */}
          <div className="hidden sm:block absolute -top-8 right-8 md:right-14 z-20">
            <SkaterCatSticker className="w-32 md:w-40" />
          </div>

          {/* Center Dynamic Tilted Statement Typography + Mint Pill CTA */}
          <div className="relative z-10 max-w-3xl mx-auto text-center">
            <h2 className="font-display font-black uppercase text-lg sm:text-2xl md:text-[27px] leading-[1.28] tracking-wide -rotate-1 drop-shadow-sm">
              Reunimos tablas, gorros skater y hardware para cada estilo y
              nivel, para que encuentres tu setup ideal y sientas la verdadera
              adrenalina en cada truco
            </h2>

            <div className="mt-8">
              <Link
                href="/productos"
                className="inline-block px-9 py-3.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-[0.15em] shadow-md transition-transform hover:scale-105"
              >
                Ir al catálogo
              </Link>
            </div>
          </div>

          {/* Bottom-Left Peace Hands Character Peeking from Bottom */}
          <div className="hidden sm:block absolute bottom-0 left-12 md:left-24 z-10">
            <PeaceHandsSticker className="w-24 md:w-28" />
          </div>

          {/* Bottom-Right Playful Knitted Skater Beanie Sticker */}
          <div className="hidden sm:block absolute bottom-6 right-12 md:right-24 z-10">
            <SkaterBeanieSticker className="w-20 md:w-24" />
          </div>
        </div>
      </section>

      {/* ================================================================ */}
      {/* 4. LOOKBOOK SECTION (4 TARJETAS VERTICALES CON PILL + INFO)      */}
      {/* ================================================================ */}
      <section id="lookbook" className="max-w-7xl mx-auto px-5 sm:px-8 pt-6 pb-20">
        <div className="flex items-end justify-between mb-6">
          <div>
            <span className="text-[11px] font-display font-bold uppercase tracking-[0.2em] text-brand-blue">
              SWITCH SKATE CULTURE
            </span>
            <h2 className="font-display font-black text-xl sm:text-2xl uppercase text-[#181F26] mt-1">
              Lookbook Temporada
            </h2>
          </div>
          <Link
            href="/productos"
            className="text-xs font-display font-bold uppercase tracking-wider text-slate-600 hover:text-brand-blue"
          >
            Comprar los looks →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {LOOKBOOK_ITEMS.map((item) => {
            const isInfoOpen = activeLookInfo === item.id;
            return (
              <div
                key={item.id}
                className="group relative h-[390px] sm:h-[420px] rounded-[22px] overflow-hidden bg-slate-900 shadow-sm"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-slate-950/20" />

                {/* Top-Right Info Circle Icon matching Reference */}
                <button
                  type="button"
                  onClick={() =>
                    setActiveLookInfo(isInfoOpen ? null : item.id)
                  }
                  aria-label={`Ver setup de ${item.badge}`}
                  className="absolute top-3.5 right-3.5 z-20 w-7 h-7 rounded-full bg-white/90 hover:bg-white text-[#181F26] flex items-center justify-center shadow transition-transform hover:scale-105"
                >
                  {isInfoOpen ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Popover Setup Details when clicking "i" */}
                <AnimatePresence>
                  {isInfoOpen ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92, y: -8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.92, y: -8 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute inset-x-4 top-13 z-20 mt-12 rounded-2xl bg-white/95 backdrop-blur-md p-4 text-[#181F26] shadow-xl"
                    >
                      <span className="text-[10px] font-display font-bold uppercase tracking-wider text-brand-blue">
                        SETUP DEL RIDER
                      </span>
                      <h4 className="font-display font-extrabold text-xs uppercase mt-0.5">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-600 mt-1">{item.gear}</p>
                      <Link
                        href={item.href}
                        className="inline-block mt-2.5 text-[11px] font-display font-bold uppercase text-emerald-700 hover:underline"
                      >
                        Ver productos de este look →
                      </Link>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* Bottom Center White Pill Label matching Reference */}
                <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
                  <Link
                    href={item.href}
                    className="px-6 py-2.5 rounded-full bg-white hover:bg-brand-mint text-[#181F26] font-display font-extrabold text-[11px] uppercase tracking-[0.14em] shadow-md transition-colors"
                  >
                    {item.badge}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
