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
      {/* Monochrome Black Banner extending behind the transparent header */}
      <section className="relative bg-gradient-to-b from-[#0A0A0A] to-[#171717] text-white pt-28 pb-14 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white text-[#111111] font-display font-extrabold text-[10px] uppercase tracking-widest">
            CATÁLOGO OFICIAL · BILBAO
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight mt-3">
            Skateboards, Gorros Skater &amp; Hardware
          </h1>
          <p className="text-sm text-neutral-300 max-w-2xl mt-2">
            Arma tu carrito libremente sin iniciar sesión. Recogida gratuita en
            Calle Esperanza (Bilbao) o envío gratis a España peninsular desde
            50,00 €.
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
