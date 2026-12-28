"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Bot,
  CheckCircle2,
  CreditCard,
  Mail,
  MapPin,
  Minus,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { useShop } from "@/context/ShopContext";
import {
  FulfillmentMethod,
  FULFILLMENT_LABELS,
  Order,
  PaymentMethod,
  PAYMENT_LABELS,
  formatEur,
} from "@/lib/types";
import { SkateProductVisual } from "./SkateProductVisual";
import { AuthFormCard } from "./AuthFormCard";
import Link from "next/link";

type CheckoutStep = "review" | "auth" | "fulfillment_payment" | "success";

export function FullScreenCheckout() {
  const {
    cart,
    user,
    isCheckoutOpen,
    closeFullScreenOrder,
    updateQuantity,
    removeFromCart,
    clearCart,
    subtotalEur,
  } = useShop();

  const [step, setStep] = useState<CheckoutStep>("review");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>("delivery");
  const [payment, setPayment] = useState<PaymentMethod>("stripe");

  // Customer contact & shipping info
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [province, setProvince] = useState("");
  const [pickupStore, setPickupStore] = useState(
    "Switch Flagship Store - Centro Skatepark"
  );
  const [notes, setNotes] = useState("");

  // Stripe card demo fields
  const [cardNumber, setCardNumber] = useState("4242 •••• •••• 4242");
  const [cardExpiry, setCardExpiry] = useState("08/29");
  const [cardCvc, setCardCvc] = useState("424");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string>("");
  const [showEmailModal, setShowEmailModal] = useState(false);

  // Sync customer name when user logs in
  useEffect(() => {
    if (user && !customerName) {
      setCustomerName(user.full_name || "");
    }
  }, [user, customerName]);

  // Reset step to review when re-opening (unless viewing a just-completed order)
  useEffect(() => {
    if (!isCheckoutOpen) {
      setTimeout(() => {
        if (completedOrder) {
          setCompletedOrder(null);
          setStep("review");
        }
      }, 250);
    }
  }, [isCheckoutOpen, completedOrder]);

  // Enforce rule: Efectivo ONLY allowed for pickup or delivery!
  useEffect(() => {
    if (fulfillment === "national_shipping" && payment === "cash") {
      setPayment("stripe");
    }
  }, [fulfillment, payment]);

  const discountEur = useMemo(() => {
    if (!appliedPromo) return 0;
    const rate = appliedPromo === "SWITCH15" ? 0.15 : 0.1;
    return Number((subtotalEur * rate).toFixed(2));
  }, [appliedPromo, subtotalEur]);

  const afterDiscount = Math.max(0, Number((subtotalEur - discountEur).toFixed(2)));

  const shippingEur = useMemo(() => {
    if (step === "review" || step === "auth") return 0;
    if (fulfillment === "pickup") return 0;
    if (fulfillment === "delivery") return afterDiscount >= 100 ? 0 : 4.5;
    return afterDiscount >= 120 ? 0 : 6.9;
  }, [step, fulfillment, afterDiscount]);

  const totalEur = Number((afterDiscount + shippingEur).toFixed(2));

  function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (["NEWSKATER", "SWITCH10", "SWITCH15"].includes(code)) {
      setAppliedPromo(code);
      setErrorMsg("");
    } else {
      setAppliedPromo(code); // Also checked server-side against admin promotions
    }
  }

  function handleProceedToPayClick() {
    setErrorMsg("");
    if (cart.length === 0) return;
    if (!user) {
      setStep("auth");
    } else {
      setStep("fulfillment_payment");
    }
  }

  async function handleFinalizeOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!user) {
      setStep("auth");
      return;
    }

    if (
      (fulfillment === "delivery" || fulfillment === "national_shipping") &&
      (!addressLine.trim() || !city.trim())
    ) {
      setErrorMsg("Por favor ingresa tu dirección y ciudad para la entrega.");
      return;
    }

    setSubmitting(true);
    try {
      // 1. Initialize payment provider session (Stripe or PayPal)
      if (payment === "stripe") {
        const stripeRes = await fetch("/api/checkout/stripe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountEur: totalEur,
            orderDraft: { fulfillmentMethod: fulfillment },
          }),
        });
        if (!stripeRes.ok) {
          const err = await stripeRes.json();
          throw new Error(err.error || "Error validando pago con Stripe");
        }
      } else if (payment === "paypal") {
        const ppRes = await fetch("/api/checkout/paypal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ amountEur: totalEur }),
        });
        if (!ppRes.ok) {
          const err = await ppRes.json();
          throw new Error(err.error || "Error conectando con PayPal");
        }
      }

      // 2. Create order -> triggers Resend automated email to user.email + Telegram Bot alert to Admin!
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
          fulfillmentMethod: fulfillment,
          paymentMethod: payment,
          customerName: customerName || user.full_name,
          customerPhone,
          shippingAddress:
            fulfillment === "pickup"
              ? { pickup_store: pickupStore }
              : {
                  address_line: addressLine,
                  city,
                  postal_code: postalCode,
                  province,
                },
          promoCode: appliedPromo || undefined,
          notes,
        }),
      });

      const data = (await orderRes.json()) as {
        order?: Order;
        emailPreviewHtml?: string;
        error?: string;
      };

      if (!orderRes.ok || !data.order) {
        throw new Error(data.error || "No se pudo procesar la orden.");
      }

      setCompletedOrder(data.order);
      setEmailPreviewHtml(data.emailPreviewHtml || "");
      clearCart();
      setStep("success");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Error inesperado al procesar el pedido."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AnimatePresence>
      {isCheckoutOpen ? (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-50 w-screen h-screen bg-[#F8FAFC] overflow-y-auto flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Terminar pedido a pantalla completa"
        >
      {/* Top Full-Screen Header Bar */}
      <div className="sticky top-0 z-20 bg-[#144675] text-white border-b border-white/15 px-5 sm:px-10 h-20 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-4">
          {step !== "review" && step !== "success" ? (
            <button
              type="button"
              onClick={() => setStep("review")}
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver al resumen
            </button>
          ) : null}
          <div>
            <span className="block font-display font-black text-sm sm:text-base uppercase tracking-wider">
              {step === "review" && "TU PEDIDO · RESUMEN COMPLETO"}
              {step === "auth" && "IDENTIFÍCATE PARA PROCEDER AL PAGO"}
              {step === "fulfillment_payment" && "ENTREGA Y MÉTODO DE PAGO"}
              {step === "success" && "¡ORDEN CONFIRMADA!"}
            </span>
            <span className="block text-[11px] text-sky-200">
              Switch Skate Shop · Compra segura en EUR (€)
            </span>
          </div>
        </div>

        {/* Stepper pills */}
        <div className="hidden lg:flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
          <span
            className={`px-3 py-1 rounded-full ${
              step === "review"
                ? "bg-brand-mint text-[#0F172A]"
                : "bg-white/10 text-white/80"
            }`}
          >
            1. Productos
          </span>
          <span className="text-white/40">→</span>
          <span
            className={`px-3 py-1 rounded-full ${
              step === "auth"
                ? "bg-brand-mint text-[#0F172A]"
                : user
                ? "bg-emerald-500/25 text-brand-mint"
                : "bg-white/10 text-white/80"
            }`}
          >
            2. Cuenta {user ? "✓" : ""}
          </span>
          <span className="text-white/40">→</span>
          <span
            className={`px-3 py-1 rounded-full ${
              step === "fulfillment_payment"
                ? "bg-brand-mint text-[#0F172A]"
                : "bg-white/10 text-white/80"
            }`}
          >
            3. Entrega y Pago
          </span>
        </div>

        <button
          type="button"
          onClick={closeFullScreenOrder}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider transition-colors"
        >
          <span>Cerrar</span>
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Full-Screen Body with Fluid Step-to-Step Transitions */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-5 sm:px-10 py-8 sm:py-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
        {/* ============================================================ */}
        {/* STEP 1: FULL-SCREEN CART & ORDER TOTALS                      */}
        {/* ============================================================ */}
        {step === "review" ? (
          cart.length === 0 ? (
            <div className="max-w-lg mx-auto my-16 text-center bg-white rounded-3xl border border-slate-200 p-10 shadow-sm">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-5">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h2 className="font-display font-black text-xl uppercase text-[#181F26]">
                Tu carrito está vacío
              </h2>
              <p className="text-sm text-slate-500 mt-2 mb-6">
                Explora nuestras tablas de skate, gorros fisherman y setups
                completos sin necesidad de iniciar sesión.
              </p>
              <button
                type="button"
                onClick={closeFullScreenOrder}
                className="px-7 py-3.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-extrabold text-xs uppercase tracking-wider"
              >
                Explorar catálogo
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left 8 cols: Full Product List */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-black text-lg sm:text-xl uppercase text-[#181F26]">
                    Productos seleccionados ({cart.reduce((a, b) => a + b.quantity, 0)})
                  </h2>
                  <button
                    type="button"
                    onClick={closeFullScreenOrder}
                    className="text-xs font-bold text-brand-blue hover:underline uppercase tracking-wider"
                  >
                    + Seguir añadiendo productos
                  </button>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 overflow-hidden shadow-sm">
                  {cart.map(({ product, quantity }) => (
                    <div
                      key={product.id}
                      className="p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5"
                    >
                      <div className="w-24 h-28 bg-slate-50 rounded-2xl border border-slate-100 shrink-0 flex items-center justify-center overflow-hidden">
                        <SkateProductVisual product={product} className="w-20 h-24" />
                      </div>

                      <div className="flex-1 text-center sm:text-left">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-brand-blue">
                          {product.subtitle}
                        </span>
                        <h3 className="font-display font-extrabold text-sm sm:text-base uppercase text-[#181F26] mt-0.5">
                          {product.name}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1">
                          Precio unitario:{" "}
                          <strong className="text-slate-700">
                            {formatEur(product.price_eur)}
                          </strong>
                        </p>
                      </div>

                      {/* Quantity Stepper */}
                      <div className="flex items-center gap-2 bg-slate-100 rounded-full p-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors"
                          aria-label="Disminuir cantidad"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center font-display font-bold text-xs text-[#181F26]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors"
                          aria-label="Aumentar cantidad"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Line Total + Remove */}
                      <div className="flex items-center gap-4">
                        <span className="font-display font-black text-base text-[#181F26] min-w-[92px] text-right">
                          {formatEur(product.price_eur * quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(product.id)}
                          className="p-2 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          aria-label="Eliminar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 4 cols: Subtotal, Promo, Total & "Proceder a pagar" */}
              <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm sticky top-28 space-y-6">
                <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                  Resumen de la Orden
                </h3>

                {/* Promo Code Box */}
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Código (ej. NEWSKATER)"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs uppercase font-semibold text-slate-800 focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider"
                  >
                    Aplicar
                  </button>
                </form>

                {appliedPromo ? (
                  <div className="flex items-center justify-between text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3.5 py-2 rounded-xl font-semibold">
                    <span>Código activo: {appliedPromo}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedPromo("");
                        setPromoInput("");
                      }}
                      className="text-emerald-700 underline"
                    >
                      Quitar
                    </button>
                  </div>
                ) : null}

                <div className="space-y-3 text-sm border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Subtotal productos</span>
                    <strong className="text-[#181F26]">
                      {formatEur(subtotalEur)}
                    </strong>
                  </div>

                  {discountEur > 0 ? (
                    <div className="flex items-center justify-between text-emerald-600 font-semibold">
                      <span>Descuento promocional</span>
                      <span>-{formatEur(discountEur)}</span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between text-slate-500 text-xs">
                    <span>Entrega (Delivery / Pickup / Nacional)</span>
                    <span>Se elige en el siguiente paso</span>
                  </div>

                  <div className="pt-4 border-t-2 border-[#181F26] flex items-center justify-between">
                    <span className="font-display font-black text-base uppercase text-[#181F26]">
                      Total Orden
                    </span>
                    <span className="font-display font-black text-2xl text-[#181F26]">
                      {formatEur(afterDiscount)}
                    </span>
                  </div>
                </div>

                {user ? (
                  <div className="p-3 rounded-2xl bg-sky-50 border border-sky-100 text-xs text-slate-700">
                    Sesión iniciada como{" "}
                    <strong className="text-brand-blue">{user.email}</strong>
                  </div>
                ) : (
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                    Al pulsar <strong>Proceder a pagar</strong> te pediremos
                    iniciar sesión o entrar con <strong>Google</strong>.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleProceedToPayClick}
                  className="w-full py-4 px-6 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-md transition-all"
                >
                  <span>Proceder a pagar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )
        ) : null}

        {/* ============================================================ */}
        {/* STEP 2: AUTH GATE (ONLY TRIGGERED WHEN CLICKING PAY)         */}
        {/* ============================================================ */}
        {step === "auth" ? (
          <div className="py-6">
            <AuthFormCard
              title="Inicia sesión para completar tu compra"
              subtitle="Inicia sesión, crea una cuenta nueva o entra rápido con Google. Enviaremos la confirmación automatizada de tu pedido al correo de tu cuenta."
              onSuccess={() => setStep("fulfillment_payment")}
            />
          </div>
        ) : null}

        {/* ============================================================ */}
        {/* STEP 3: DELIVERY / PICKUP / NATIONAL + PAYMENT METHODS       */}
        {/* ============================================================ */}
        {step === "fulfillment_payment" ? (
          <form
            onSubmit={handleFinalizeOrder}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          >
            <div className="lg:col-span-8 space-y-8">
              {/* Logged in banner */}
              {user ? (
                <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                    <span>
                      Comprando como <strong>{user.full_name}</strong> (
                      <span className="text-brand-blue font-semibold">
                        {user.email}
                      </span>
                      )
                    </span>
                  </div>
                  <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                    Confirmación vía Resend
                  </span>
                </div>
              ) : null}

              {/* QUESTION 1: DELIVERY, PICKUP OR ENVÍO NACIONAL */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                <div>
                  <span className="text-[11px] font-display font-bold uppercase tracking-widest text-brand-blue">
                    PASO 1 DE 2
                  </span>
                  <h3 className="font-display font-black text-lg uppercase text-[#181F26] mt-1">
                    ¿Cómo deseas recibir tu pedido?
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    {
                      id: "delivery" as FulfillmentMethod,
                      title: "Delivery",
                      desc: "Entrega local rápida en el día",
                      price: afterDiscount >= 100 ? "GRATIS" : "4,50 €",
                      icon: Truck,
                    },
                    {
                      id: "pickup" as FulfillmentMethod,
                      title: "Pickup",
                      desc: "Retiro directo en nuestra Skate Shop",
                      price: "GRATIS",
                      icon: Store,
                    },
                    {
                      id: "national_shipping" as FulfillmentMethod,
                      title: "Envío Nacional",
                      desc: "Mensajería 24/48h a todo el país",
                      price: afterDiscount >= 120 ? "GRATIS" : "6,90 €",
                      icon: Package,
                    },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const selected = fulfillment === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFulfillment(opt.id)}
                        className={`text-left p-5 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                          selected
                            ? "border-brand-blue bg-sky-50/70 shadow-sm"
                            : "border-slate-200 hover:border-slate-300 bg-white"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                selected
                                  ? "bg-brand-blue text-white"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className="text-xs font-display font-extrabold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                              {opt.price}
                            </span>
                          </div>
                          <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                            {opt.title}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {opt.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Contact & Dynamic Destination Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nombre de quien recibe / retira
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Nombre y apellido"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Teléfono / WhatsApp de contacto
                    </label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+34 600 000 000"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                    />
                  </div>

                  {fulfillment === "pickup" ? (
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Selecciona punto de Pickup
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-brand-blue absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <select
                          value={pickupStore}
                          onChange={(e) => setPickupStore(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 bg-white focus:outline-none focus:border-brand-blue"
                        >
                          <option value="Switch Flagship Store - Centro Skatepark">
                            Switch Flagship Store — Calle Fuencarral 88 (Horario 10:30 - 21:00)
                          </option>
                          <option value="Switch Bowl Spot - MACBA / Paral·lel">
                            Switch Spot Barcelona — Av. Paral·lel 114 (Horario 11:00 - 20:30)
                          </option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Dirección exacta (Calle, número, piso)
                        </label>
                        <input
                          type="text"
                          required
                          value={addressLine}
                          onChange={(e) => setAddressLine(e.target.value)}
                          placeholder="Ej. Calle Gran Vía 42, Piso 3B"
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Ciudad
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Madrid"
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Código Postal
                          </label>
                          <input
                            type="text"
                            required
                            value={postalCode}
                            onChange={(e) => setPostalCode(e.target.value)}
                            placeholder="28013"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Provincia
                          </label>
                          <input
                            type="text"
                            value={province}
                            onChange={(e) => setProvince(e.target.value)}
                            placeholder="Madrid"
                            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Notas del pedido (opcional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Instrucciones para el repartidor o montaje de lija..."
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                    />
                  </div>
                </div>
              </div>

              {/* QUESTION 2: PAYMENT METHODS (Stripe, PayPal, Efectivo ONLY pickup/delivery) */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                <div>
                  <span className="text-[11px] font-display font-bold uppercase tracking-widest text-brand-blue">
                    PASO 2 DE 2
                  </span>
                  <h3 className="font-display font-black text-lg uppercase text-[#181F26] mt-1">
                    Selecciona tu método de pago
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* STRIPE */}
                  <button
                    type="button"
                    onClick={() => setPayment("stripe")}
                    className={`text-left p-5 rounded-2xl border-2 transition-all ${
                      payment === "stripe"
                        ? "border-brand-blue bg-sky-50/70"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3">
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                      Stripe
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Tarjeta Visa, Mastercard, Apple Pay
                    </p>
                  </button>

                  {/* PAYPAL */}
                  <button
                    type="button"
                    onClick={() => setPayment("paypal")}
                    className={`text-left p-5 rounded-2xl border-2 transition-all ${
                      payment === "paypal"
                        ? "border-brand-blue bg-sky-50/70"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#003087] text-white flex items-center justify-center mb-3">
                      <Wallet className="w-5 h-5" />
                    </div>
                    <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                      PayPal
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Pago rápido y protegido con PayPal
                    </p>
                  </button>

                  {/* EFECTIVO (ONLY PICKUP OR DELIVERY) */}
                  {fulfillment !== "national_shipping" ? (
                    <button
                      type="button"
                      onClick={() => setPayment("cash")}
                      className={`text-left p-5 rounded-2xl border-2 transition-all ${
                        payment === "cash"
                          ? "border-brand-blue bg-sky-50/70"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3">
                        <Banknote className="w-5 h-5" />
                      </div>
                      <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                        Efectivo
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Paga al recibir tu Delivery o en Pickup
                      </p>
                    </button>
                  ) : (
                    <div className="text-left p-5 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed">
                      <div className="w-10 h-10 rounded-xl bg-slate-300 text-slate-500 flex items-center justify-center mb-3">
                        <Banknote className="w-5 h-5" />
                      </div>
                      <div className="font-display font-extrabold text-sm uppercase text-slate-500">
                        Efectivo
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Solo disponible para Pickup o Delivery local
                      </p>
                    </div>
                  )}
                </div>

                {/* Payment Method Contextual UI */}
                {payment === "stripe" ? (
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                        Datos de Tarjeta · Stripe Checkout
                      </span>
                      <span className="text-[11px] font-semibold text-indigo-600">
                        Cifrado SSL 256-bit
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="Número de tarjeta"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="MM/AA"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                        />
                        <input
                          type="text"
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value)}
                          placeholder="CVC"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {payment === "paypal" ? (
                  <div className="p-4 rounded-2xl bg-[#003087]/5 border border-[#003087]/20 text-xs text-slate-700">
                    Al confirmar, procesaremos el cobro seguro de{" "}
                    <strong>{formatEur(totalEur)}</strong> mediante{" "}
                    <strong>PayPal Express</strong> asociado a tu pedido.
                  </div>
                ) : null}

                {payment === "cash" ? (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    Abonarás <strong>{formatEur(totalEur)}</strong> en efectivo{" "}
                    {fulfillment === "pickup"
                      ? "directamente en el mostrador de Switch Skate Shop al retirar."
                      : "directamente a nuestro rider repartidor al entregarte el pedido."}
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right 4 cols: Final Totals & Submit Button */}
            <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm sticky top-28 space-y-5">
              <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                Total a Confirmar
              </h3>

              <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 pr-1">
                {cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-700 font-medium">
                      {quantity}× {product.name}
                    </span>
                    <strong className="text-slate-900">
                      {formatEur(product.price_eur * quantity)}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <strong>{formatEur(subtotalEur)}</strong>
                </div>
                {discountEur > 0 ? (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>Descuento ({appliedPromo})</span>
                    <span>-{formatEur(discountEur)}</span>
                  </div>
                ) : null}
                <div className="flex justify-between text-slate-600">
                  <span>{FULFILLMENT_LABELS[fulfillment]}</span>
                  <strong>
                    {shippingEur === 0 ? "GRATIS" : formatEur(shippingEur)}
                  </strong>
                </div>
                <div className="flex justify-between text-slate-600 text-xs">
                  <span>Método de pago</span>
                  <span className="font-bold text-slate-800">
                    {PAYMENT_LABELS[payment]}
                  </span>
                </div>
                <div className="pt-3 border-t-2 border-[#181F26] flex justify-between items-center">
                  <span className="font-display font-black text-base uppercase text-[#181F26]">
                    TOTAL
                  </span>
                  <span className="font-display font-black text-2xl text-[#181F26]">
                    {formatEur(totalEur)}
                  </span>
                </div>
              </div>

              {errorMsg ? (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {errorMsg}
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-4 px-6 rounded-full bg-brand-mint hover:bg-brand-mintHover disabled:opacity-60 text-[#0F172A] font-display font-black text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all"
              >
                {submitting
                  ? "Procesando orden..."
                  : `Confirmar y Pagar ${formatEur(totalEur)}`}
              </button>
            </div>
          </form>
        ) : null}

        {/* ============================================================ */}
        {/* STEP 4: ORDER COMPLETED + RESEND + ADMIN BOT CONFIRMATION    */}
        {/* ============================================================ */}
        {step === "success" && completedOrder ? (
          <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg p-7 sm:p-10 text-center space-y-6">
            <div className="w-16 h-16 rounded-2xl bg-brand-mint/25 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <span className="inline-block px-3.5 py-1 rounded-full bg-brand-blue text-white font-display font-bold text-xs uppercase tracking-widest">
                ORDEN {completedOrder.order_number}
              </span>
              <h2 className="font-display font-black text-2xl sm:text-3xl uppercase text-[#181F26] mt-3">
                ¡Pedido completado con éxito!
              </h2>
              <p className="text-sm text-slate-600 mt-2">
                Gracias por patinar con Switch Skate Shop,{" "}
                <strong>{completedOrder.customer_name}</strong>.
              </p>
            </div>

            {/* Automated Resend + Admin Bot Notification Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
              <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-display font-bold uppercase text-brand-blue">
                  <Mail className="w-4 h-4" />
                  <span>Correo Resend Enviado</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Hemos enviado el recibo automatizado al correo de tu cuenta:{" "}
                  <strong>{completedOrder.customer_email}</strong>
                </p>
                {emailPreviewHtml ? (
                  <button
                    type="button"
                    onClick={() => setShowEmailModal(true)}
                    className="text-[11px] font-bold text-brand-blue underline pt-1"
                  >
                    Ver correo generado por Resend →
                  </button>
                ) : null}
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-display font-bold uppercase text-emerald-800">
                  <Bot className="w-4 h-4" />
                  <span>Equipo en Preparación</span>
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">
                  Nuestro equipo ya recibió el aviso instantáneo de tu pedido y
                  estamos alistando tus productos.
                </p>
                {user?.role === "admin" ? (
                  <Link
                    href="/admin"
                    onClick={closeFullScreenOrder}
                    className="inline-block text-[11px] font-bold text-emerald-800 underline pt-1"
                  >
                    Ver orden en Panel de Admin →
                  </Link>
                ) : null}
              </div>
            </div>

            {/* Summary Receipt */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 text-left space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Modalidad de entrega:</span>
                <strong className="text-slate-900">
                  {FULFILLMENT_LABELS[completedOrder.fulfillment_method]}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Método de pago:</span>
                <strong className="text-slate-900">
                  {PAYMENT_LABELS[completedOrder.payment_method]}
                </strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-display font-black text-[#181F26]">
                <span>Total orden:</span>
                <span>{formatEur(completedOrder.total_eur)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={closeFullScreenOrder}
                className="px-8 py-3.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider"
              >
                Volver a la tienda
              </button>
            </div>
          </div>
        ) : null}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Modal Preview of Automated Resend Email */}
      <AnimatePresence>
        {showEmailModal && emailPreviewHtml ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/65 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 bg-[#181F26] text-white flex items-center justify-between">
                <span className="text-xs font-display font-bold uppercase tracking-wider">
                  Vista Previa · Correo Automatizado Resend
                </span>
                <button
                  type="button"
                  onClick={() => setShowEmailModal(false)}
                  className="p-1.5 rounded-full hover:bg-white/15"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <iframe
                title="Vista previa correo Resend"
                srcDoc={emailPreviewHtml}
                className="w-full h-[65vh] border-0"
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
