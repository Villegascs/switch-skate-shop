import React from "react";
import Link from "next/link";
import { Award, Flame, Layers, Users } from "lucide-react";
import { SkaterCatSticker } from "@/components/StreetStickers";

export default function SobreNosotrosPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Header extending behind the transparent header */}
      <section className="relative bg-[#17558E] text-white pt-32 pb-20 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-25 pointer-events-none" />
        <div className="relative max-w-5xl mx-auto text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-mint text-[#0F172A] font-display font-extrabold text-[10px] uppercase tracking-widest">
            NUESTRA HISTORIA
          </span>
          <h1 className="font-display font-black text-3xl sm:text-5xl uppercase mt-4 leading-tight">
            Nacidos en el asfalto, construidos para patinar
          </h1>
          <p className="max-w-2xl mx-auto mt-4 text-sm sm:text-base text-sky-100 leading-relaxed">
            Switch Skate Shop nació en las plazas y spots callejeros con una
            misión clara: diseñar tablas con pop duradero, gorros skater que
            resistan cada sesión y apoyar a la escena local todos los días.
          </p>
        </div>
      </section>

      {/* Editorial Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="grid grid-cols-2 gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://qlgfkqpysyvfwdymmjjo.supabase.co/storage/v1/object/public/product-images/site/lookbook-street.jpg"
            alt="Street Skateboarding Switch"
            className="rounded-3xl h-80 w-full object-cover shadow-md"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://qlgfkqpysyvfwdymmjjo.supabase.co/storage/v1/object/public/product-images/site/lookbook-beanies.jpg"
            alt="Gorros Skater Switch"
            className="rounded-3xl h-80 w-full object-cover mt-8 shadow-md"
          />
        </div>

        <div className="space-y-6">
          <span className="text-xs font-display font-bold uppercase tracking-widest text-brand-blue">
            POR SKATERS, PARA SKATERS
          </span>
          <h2 className="font-display font-black text-2xl sm:text-3xl uppercase text-[#181F26] leading-snug">
            Arce Canadiense Resin-7 y Streetwear Funcional
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Cada tabla Switch se prensa individualmente en frío con 7 láminas de
            arce duro norteamericano y resina epóxica de alto impacto, logrando
            mayor rigidez y un pop que no se apaga a las dos semanas.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Nuestros icónicos gorros skater <strong>Fisherman</strong> y{" "}
            <strong>Dock Beanies</strong> están tejidos en punto canalé
            transpirable de ajuste firme para que patines cómodo de día o en
            sesiones nocturnas.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            {[
              {
                icon: Layers,
                title: "7 Láminas Grado A",
                desc: "Prensado individual con garantía de pop.",
              },
              {
                icon: Flame,
                title: "Ediciones Limitadas",
                desc: "Gráficos creados junto a artistas urbanos.",
              },
              {
                icon: Users,
                title: "Team & Comunidad",
                desc: "Eventos, jams de calle y talleres gratuitos.",
              },
              {
                icon: Award,
                title: "Montaje Experto",
                desc: "Armamos tu setup completo listo para rodar.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-100"
                >
                  <Icon className="w-5 h-5 text-brand-blue mb-2" />
                  <h3 className="font-display font-bold text-xs uppercase text-[#181F26]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA Card */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="relative rounded-3xl bg-[#2B689E] text-white p-10 sm:p-14 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden">
          <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <h3 className="font-display font-black text-xl sm:text-2xl uppercase">
              ¿Listo para estrenar tabla o gorro skater?
            </h3>
            <p className="text-sm text-sky-100 mt-2">
              Usa el código <strong>NEWSKATER</strong> en tu primer pedido y
              recibe un 10% de descuento directo.
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-4">
            <SkaterCatSticker className="w-24 hidden md:block" />
            <Link
              href="/productos"
              className="px-8 py-4 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-widest shrink-0"
            >
              Ver Productos
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
