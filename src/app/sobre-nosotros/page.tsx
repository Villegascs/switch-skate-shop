import React from "react";
import Link from "next/link";
import { Award, Flame, Layers, Users } from "lucide-react";
import { SkaterCatSticker } from "@/components/StreetStickers";

export default function SobreNosotrosPage() {
  return (
    <div className="min-h-screen bg-white text-[#111111]">
      {/* Monochrome Hero Header extending behind the transparent header */}
      <section className="relative bg-gradient-to-b from-[#0A0A0A] to-[#171717] text-white pt-32 pb-20 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
        <div className="relative max-w-5xl mx-auto text-center">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white text-[#111111] font-display font-extrabold text-[10px] uppercase tracking-widest">
            NUESTRA HISTORIA · BILBAO
          </span>
          <h1 className="font-display font-black text-3xl sm:text-5xl uppercase mt-4 leading-tight">
            Nacidos en el asfalto, construidos para patinar
          </h1>
          <p className="max-w-2xl mx-auto mt-4 text-sm sm:text-base text-neutral-300 leading-relaxed">
            Switch Skate Shop nació en las calles de Bilbao (Calle Esperanza)
            con una misión clara: ofrecer tablas con pop duradero, gorros skater
            que resistan cada sesión y apoyar a la escena local todos los días.
          </p>
        </div>
      </section>

      {/* Editorial Grid with the Two Uploaded Photos */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-16 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="grid grid-cols-2 gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/sobre-nosotros-1.jpg"
            alt="Gorros Skater Switch Streetwear"
            className="rounded-3xl aspect-[4/5] w-full object-cover object-top shadow-md"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/sobre-nosotros-2.jpg"
            alt="Street Skateboarding Switch Skate Shop"
            className="rounded-3xl aspect-[4/5] w-full object-cover object-center mt-8 shadow-md"
          />
        </div>

        <div className="space-y-6">
          <span className="text-xs font-display font-bold uppercase tracking-widest text-neutral-500">
            POR SKATERS, PARA SKATERS
          </span>
          <h2 className="font-display font-black text-2xl sm:text-3xl uppercase text-[#111111] leading-snug">
            Arce Canadiense Resin-7 y Streetwear Funcional
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Cada tabla Switch se prensa individualmente en frío con 7 láminas de
            arce duro norteamericano y resina epóxica de alto impacto, logrando
            mayor rigidez y un pop que no se apaga a las dos semanas.
          </p>
          <p className="text-sm text-neutral-600 leading-relaxed">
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
                desc: "Eventos, jams de calle y escena local en Bilbao.",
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
                  className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200"
                >
                  <Icon className="w-5 h-5 text-[#111111] mb-2" />
                  <h3 className="font-display font-bold text-xs uppercase text-[#111111]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-neutral-500 mt-1">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Monochrome CTA Card */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="relative rounded-3xl bg-[#111111] text-white p-10 sm:p-14 flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden">
          <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
          <div className="relative z-10 max-w-xl">
            <h3 className="font-display font-black text-xl sm:text-2xl uppercase">
              ¿Listo para estrenar tabla o gorro skater?
            </h3>
            <p className="text-sm text-neutral-300 mt-2">
              Usa el código <strong className="text-white">NEWSKATER</strong> en
              tu primer pedido y recibe un 10% de descuento directo.
            </p>
          </div>
          <div className="relative z-10 flex items-center gap-4">
            <SkaterCatSticker className="w-24 hidden md:block" />
            <Link
              href="/productos"
              className="px-8 py-4 rounded-full bg-white hover:bg-neutral-200 text-[#111111] font-display font-black text-xs uppercase tracking-widest shrink-0"
            >
              Ver Productos
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
