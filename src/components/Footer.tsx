"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Send } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [joined, setJoined] = useState(false);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  async function handleJoinCrew(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    try {
      await fetch("/api/admin/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_customer",
          email: email.trim(),
          full_name: email.split("@")[0],
        }),
      });
      setJoined(true);
      setEmail("");
    } catch {
      // ignore
    }
  }

  return (
    <footer className="bg-[#181F26] text-white border-t border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-1 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-mint text-[#0F172A] flex items-center justify-center font-display font-black text-base">
              SW
            </div>
            <div>
              <span className="block font-display font-black text-base tracking-wider uppercase">
                SWITCH
              </span>
              <span className="block text-[10px] tracking-[0.24em] text-slate-400 uppercase">
                SKATE SHOP
              </span>
            </div>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            Tablas de 7 láminas de arce canadiense, gorros skater fisherman,
            setups completos y cultura de calle hecha por y para skaters.
          </p>
        </div>

        <div>
          <h4 className="font-display font-bold text-xs uppercase tracking-[0.16em] text-brand-mint mb-4">
            Navegación
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li>
              <Link href="/" className="hover:text-brand-mint transition-colors">
                Inicio
              </Link>
            </li>
            <li>
              <Link
                href="/productos"
                className="hover:text-brand-mint transition-colors"
              >
                Catálogo de Productos
              </Link>
            </li>
            <li>
              <Link
                href="/sobre-nosotros"
                className="hover:text-brand-mint transition-colors"
              >
                Sobre nosotros
              </Link>
            </li>
            <li>
              <Link
                href="/contacto"
                className="hover:text-brand-mint transition-colors"
              >
                Contacto &amp; Tienda
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-xs uppercase tracking-[0.16em] text-brand-mint mb-4">
            Categorías
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li>
              <Link
                href="/productos?categoria=skateboards"
                className="hover:text-brand-mint transition-colors"
              >
                Tablas Skateboard Pro
              </Link>
            </li>
            <li>
              <Link
                href="/productos?categoria=gorros"
                className="hover:text-brand-mint transition-colors"
              >
                Gorros de Skater (Beanies)
              </Link>
            </li>
            <li>
              <Link
                href="/productos?categoria=completos"
                className="hover:text-brand-mint transition-colors"
              >
                Skateboards Completos
              </Link>
            </li>
            <li>
              <Link
                href="/productos?categoria=accesorios"
                className="hover:text-brand-mint transition-colors"
              >
                Ruedas, Ejes &amp; Hardware
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-xs uppercase tracking-[0.16em] text-brand-mint mb-4">
            Únete al Crew (Drops &amp; Promos)
          </h4>
          <p className="text-xs text-slate-400 mb-3">
            Recibe descuentos exclusivos y lanzamientos limitados directo en tu
            correo.
          </p>
          {joined ? (
            <div className="flex items-center gap-2 text-xs font-bold text-brand-mint bg-brand-mint/10 border border-brand-mint/30 rounded-xl px-3.5 py-3">
              <Check className="w-4 h-4" />
              <span>¡Suscrito! Usa NEWSKATER para 10% OFF.</span>
            </div>
          ) : (
            <form onSubmit={handleJoinCrew} className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="flex-1 min-w-0 rounded-full bg-white/10 border border-white/15 px-4 py-2.5 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-brand-mint"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-bold text-xs inline-flex items-center justify-center transition-colors"
                aria-label="Suscribirse"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 py-5 px-5 sm:px-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Switch Skate Shop · Todos los derechos
        reservados.
      </div>
    </footer>
  );
}
