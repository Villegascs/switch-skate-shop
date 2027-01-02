"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { SwitchLogo } from "@/components/SwitchLogo";

export default function ContactoPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Asesoría de tabla / medida");
  const [message, setMessage] = useState("");
  const [subscribe, setSubscribe] = useState(true);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, topic, message, subscribe }),
      });
      if (res.ok) {
        setSent(true);
        setName("");
        setEmail("");
        setMessage("");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <section className="relative bg-gradient-to-b from-[#0A0A0A] to-[#171717] text-white pt-28 pb-14 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white text-[#111111] font-display font-extrabold text-[10px] uppercase tracking-widest">
            HABLEMOS DE SKATE · BILBAO
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl uppercase mt-3">
            Contacto &amp; Tienda Física en Bilbao
          </h1>
          <p className="text-sm text-neutral-300 max-w-2xl mt-2">
            ¿Dudas sobre qué ancho de tabla elegir (8.0&quot;, 8.25&quot;, 8.38&quot;)
            o sobre tu pedido? Escríbenos o pásate por nuestra tienda en Calle
            Esperanza.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Bilbao Store Card */}
        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 sm:p-7 rounded-3xl bg-neutral-50 border border-neutral-200 space-y-5">
            <div className="flex items-center gap-3.5">
              <SwitchLogo className="w-16 h-16" />
              <div>
                <h2 className="font-display font-black text-base uppercase text-[#111111]">
                  Switch Skate Shop
                </h2>
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                  Bilbao · Tienda Oficial
                </span>
              </div>
            </div>

            <div className="flex items-start gap-3 text-sm text-neutral-600">
              <MapPin className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
              <div>
                <strong className="block text-[#111111]">
                  Bilbao (Recogida en tienda gratuita)
                </strong>
                Calle Esperanza, Bilbao, Bizkaia
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-neutral-600">
              <Phone className="w-5 h-5 text-[#111111] shrink-0" />
              <strong className="text-[#111111]">617 663 599</strong>
            </div>

            <div className="flex items-start gap-3 text-sm text-neutral-600">
              <Clock className="w-5 h-5 text-[#111111] shrink-0 mt-0.5" />
              <div>
                <strong className="block text-[#111111]">Horario</strong>
                Lunes a Sábado: 10:30 – 20:30
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-neutral-600">
              <Mail className="w-5 h-5 text-[#111111] shrink-0" />
              <span>webswitchskateshop@gmail.com</span>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="lg:col-span-7">
          <div className="bg-white rounded-3xl border border-neutral-200 p-7 sm:p-9 shadow-sm">
            {sent ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-neutral-100 text-[#111111] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-display font-black text-xl uppercase text-[#111111]">
                  ¡Mensaje recibido!
                </h3>
                <p className="text-sm text-neutral-600 max-w-md mx-auto">
                  Nuestro equipo de riders te responderá a tu correo lo antes
                  posible.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-6 py-2.5 rounded-full bg-[#111111] text-white text-xs font-display font-bold uppercase tracking-wider"
                >
                  Enviar otro mensaje
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="font-display font-black text-lg uppercase text-[#111111]">
                  Envíanos un mensaje
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Tu nombre
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nombre"
                      className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">
                      Correo electrónico
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Motivo
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm text-[#111111] bg-white focus:outline-none focus:border-[#111111]"
                  >
                    <option value="Asesoría de tabla / medida">
                      Asesoría de tabla / medida
                    </option>
                    <option value="Estado de mi pedido">
                      Estado de mi pedido
                    </option>
                    <option value="Recogida en tienda Bilbao">
                      Recogida en tienda (Bilbao)
                    </option>
                    <option value="Colaboraciones & Skate Team">
                      Colaboraciones &amp; Skate Team
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">
                    Mensaje
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Cuéntanos en qué podemos ayudarte..."
                    className="w-full rounded-xl border border-neutral-200 px-3.5 py-2.5 text-sm text-[#111111] focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-neutral-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={subscribe}
                    onChange={(e) => setSubscribe(e.target.checked)}
                    className="rounded border-neutral-300 text-[#111111]"
                  />
                  <span>
                    Quiero recibir promociones exclusivas y códigos de descuento
                    de Switch Skate Shop.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="px-8 py-3.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-display font-black text-xs uppercase tracking-wider inline-flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{loading ? "Enviando..." : "Enviar mensaje"}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
