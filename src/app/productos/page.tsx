import React from "react";
import { getProducts } from "@/lib/store";
import { CatalogClient } from "@/components/CatalogClient";

export const dynamic = "force-dynamic";

export default async function ProductosPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string; favoritos?: string }>;
}) {
  const params = await searchParams;
  const products = await getProducts(false);

  return (
    <div className="min-h-screen bg-white">
      {/* Page Banner extending behind the transparent header */}
      <section className="relative bg-gradient-to-r from-[#134370] to-[#1D5E9A] text-white pt-28 pb-14 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-mint text-[#0F172A] font-display font-extrabold text-[10px] uppercase tracking-widest">
            CATÁLOGO OFICIAL
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight mt-3">
            Skateboards, Gorros Skater &amp; Hardware
          </h1>
          <p className="text-sm text-sky-100 max-w-2xl mt-2">
            Arma tu carrito libremente sin iniciar sesión. Todas nuestras tablas
            incluyen lija perforada gratis y envío 24/48h o Pickup inmediato.
          </p>
        </div>
      </section>

      <CatalogClient
        products={products}
        initialCategory={params.categoria}
        initialFavoritesOnly={params.favoritos === "1"}
      />
    </div>
  );
}
