"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Package,
  ShoppingBag,
  Store,
  Truck,
} from "lucide-react";
import {
  FULFILLMENT_LABELS,
  Order,
  PAYMENT_LABELS,
  PAYMENT_STATUS_LABELS,
  SHIPPING_STATUS_LABELS,
  ShippingStatus,
  formatEur,
} from "@/lib/types";
import { useShop } from "@/context/ShopContext";
import { AuthFormCard } from "./AuthFormCard";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const HOME_FLOW: ShippingStatus[] = [
  "pending_preparation",
  "preparing",
  "shipped",
  "delivered",
];

const PICKUP_FLOW: ShippingStatus[] = [
  "pending_preparation",
  "preparing",
  "ready_for_pickup",
  "picked_up",
];

export function CustomerOrdersClient({
  initialOrders,
}: {
  initialOrders: Order[];
}) {
  const { user } = useShop();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [loading, setLoading] = useState(false);

  const refreshMyOrders = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { orders?: Order[] };
        if (data.orders) setOrders(data.orders);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void refreshMyOrders();
    } else {
      setOrders([]);
    }
  }, [user, refreshMyOrders]);

  // Live Realtime updates when Admin changes shipping status or tracking
  useEffect(() => {
    if (!user) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`customer-orders-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          void refreshMyOrders();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, refreshMyOrders]);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Top Hero Banner preserving transparent Navbar contrast */}
      <section className="bg-gradient-to-br from-[#10385F] via-[#144675] to-[#1D5E9A] text-white pt-28 pb-14 px-5 sm:px-8">
        <div className="max-w-5xl mx-auto space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-brand-mint text-[#0F172A] font-display font-extrabold text-[10px] uppercase tracking-widest">
            SWITCH SKATE SHOP · BILBAO
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl uppercase tracking-tight">
            Mis Pedidos y Seguimiento
          </h1>
          <p className="text-sm text-sky-100 max-w-2xl">
            Consulta en tiempo real el estado de preparación, recogida en nuestra
            tienda de Bilbao o el enlace de seguimiento del transportista.
          </p>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-10">
        {!user ? (
          <div className="py-4">
            <AuthFormCard
              title="Inicia sesión para consultar tus pedidos"
              subtitle="Accede con tu correo o con Google para ver el estado y seguimiento en vivo de tus compras."
              onSuccess={() => void refreshMyOrders()}
            />
          </div>
        ) : orders.length === 0 && !loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm max-w-lg mx-auto space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="font-display font-black text-xl uppercase text-[#181F26]">
              Aún no tienes pedidos registrados
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Cuando realices un pedido con <strong>{user.email}</strong>, aquí
              podrás seguir cada etapa del envío o saber cuándo está listo para
              recoger en Bilbao.
            </p>
            <Link
              href="/productos"
              className="inline-block px-7 py-3.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider"
            >
              Ver catálogo
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const isPickup = order.fulfillment_method === "pickup";
              const steps = isPickup ? PICKUP_FLOW : HOME_FLOW;
              const currentStepIdx = steps.indexOf(order.shipping_status);

              return (
                <article
                  key={order.id}
                  className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
                >
                  {/* Order Top Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-black text-lg text-[#181F26]">
                          Pedido #{order.order_number}
                        </span>
                        <span className="px-3 py-1 rounded-full text-[11px] font-display font-extrabold uppercase bg-sky-100 text-brand-blue">
                          {SHIPPING_STATUS_LABELS[order.shipping_status] ||
                            "Pendiente de preparación"}
                        </span>
                        <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase bg-emerald-100 text-emerald-800">
                          {PAYMENT_STATUS_LABELS[order.payment_status] ||
                            order.payment_status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Realizado el{" "}
                        {new Date(order.created_at).toLocaleDateString("es-ES", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        · Pago: {PAYMENT_LABELS[order.payment_method]}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Importe Total
                      </span>
                      <span className="font-display font-black text-2xl text-[#181F26]">
                        {formatEur(order.total_eur)}
                      </span>
                    </div>
                  </div>

                  {/* Shipping Progress Stepper */}
                  {order.shipping_status === "cancelled" ? (
                    <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-bold text-rose-800">
                      Este envío ha sido marcado como cancelado.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {steps.map((st, idx) => {
                        const completed =
                          currentStepIdx >= 0 && idx <= currentStepIdx;
                        return (
                          <div
                            key={st}
                            className={`rounded-2xl border p-3.5 text-xs transition-colors ${
                              completed
                                ? "border-emerald-300 bg-emerald-50/70 text-emerald-950"
                                : "border-slate-200 bg-slate-50 text-slate-400"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 font-display font-bold text-[11px] uppercase">
                              <CheckCircle2
                                className={`w-4 h-4 shrink-0 ${
                                  completed
                                    ? "text-emerald-600"
                                    : "text-slate-300"
                                }`}
                              />
                              <span>Paso {idx + 1}</span>
                            </div>
                            <div className="font-bold mt-1">
                              {SHIPPING_STATUS_LABELS[st]}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Carrier & Tracking Card (when assigned by Admin) */}
                  {order.carrier_name ||
                  order.tracking_number ||
                  order.tracking_url ? (
                    <div className="rounded-2xl bg-[#181F26] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2 text-brand-mint font-display font-extrabold uppercase tracking-wider">
                          <Truck className="w-4 h-4" />
                          <span>Información de Seguimiento</span>
                        </div>
                        <div className="text-slate-200 space-x-3">
                          {order.carrier_name ? (
                            <span>
                              Transportista:{" "}
                              <strong className="text-white">
                                {order.carrier_name}
                              </strong>
                            </span>
                          ) : null}
                          {order.tracking_number ? (
                            <span>
                              Nº seguimiento:{" "}
                              <strong className="font-mono text-brand-mint">
                                {order.tracking_number}
                              </strong>
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {order.tracking_url ? (
                        <a
                          href={order.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider shrink-0"
                        >
                          <span>Seguir paquete</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Delivery Destination Snapshot + Items Breakdown */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-1">
                    <div className="md:col-span-5 rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
                      <div className="flex items-center gap-2 font-display font-bold uppercase text-[#181F26]">
                        {isPickup ? (
                          <Store className="w-4 h-4 text-emerald-700" />
                        ) : (
                          <MapPin className="w-4 h-4 text-brand-blue" />
                        )}
                        <span>
                          {order.shipping_method_name ||
                            FULFILLMENT_LABELS[order.fulfillment_method]}
                        </span>
                      </div>

                      {isPickup ? (
                        <p className="text-slate-700 leading-relaxed">
                          <strong>Tienda:</strong>{" "}
                          {order.shipping_address.pickup_store ||
                            "Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao"}
                        </p>
                      ) : (
                        <div className="text-slate-700 space-y-0.5 leading-relaxed">
                          <div className="font-semibold">
                            {order.shipping_address.full_name ||
                              order.customer_name}
                          </div>
                          <div>
                            {order.shipping_address.address_line}
                            {order.shipping_address.floor_door
                              ? `, ${order.shipping_address.floor_door}`
                              : ""}
                          </div>
                          <div>
                            {order.shipping_address.postal_code}{" "}
                            {order.shipping_address.city} (
                            {order.shipping_address.province})
                          </div>
                          <div>
                            {order.shipping_address.country_name || "España"}
                          </div>
                          {order.shipping_address.instructions ? (
                            <div className="text-slate-500 pt-1">
                              Notas: {order.shipping_address.instructions}
                            </div>
                          ) : null}
                        </div>
                      )}

                      {order.shipping_estimated_days ? (
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-blue pt-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            Plazo estimado: {order.shipping_estimated_days}
                          </span>
                        </div>
                      ) : null}
                    </div>

                    <div className="md:col-span-7 space-y-3">
                      <div className="text-xs font-display font-bold uppercase text-slate-500 flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5" />
                        <span>Artículos del pedido</span>
                      </div>

                      <div className="divide-y divide-slate-100 text-xs border border-slate-100 rounded-2xl px-4">
                        {order.items.map((item) => (
                          <div
                            key={item.id}
                            className="py-2.5 flex items-center justify-between gap-2"
                          >
                            <span className="text-slate-800">
                              <strong>{item.quantity}×</strong>{" "}
                              {item.product_name}
                            </span>
                            <strong className="text-[#181F26]">
                              {formatEur(item.line_total_eur)}
                            </strong>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 text-xs pt-1 px-1">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal productos</span>
                          <strong>{formatEur(order.subtotal_eur)}</strong>
                        </div>
                        {order.discount_eur > 0 ? (
                          <div className="flex justify-between text-emerald-700 font-semibold">
                            <span>
                              Descuento ({order.promo_code || "PROMO"})
                            </span>
                            <span>-{formatEur(order.discount_eur)}</span>
                          </div>
                        ) : null}
                        <div className="flex justify-between text-slate-600">
                          <span>Envío aplicado</span>
                          <strong>
                            {order.shipping_eur === 0
                              ? "0,00 € (GRATIS)"
                              : formatEur(order.shipping_eur)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
