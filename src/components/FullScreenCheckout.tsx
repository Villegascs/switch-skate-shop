"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  LogOut,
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
import Link from "next/link";
import { useShop } from "@/context/ShopContext";
import {
  FULFILLMENT_LABELS,
  Order,
  PaymentMethod,
  PAYMENT_LABELS,
  SHIPPING_STATUS_LABELS,
  ShippingMethod,
  ShippingZone,
  centsToEur,
  eurToCents,
  formatEur,
} from "@/lib/types";
import {
  INITIAL_SHIPPING_METHODS,
  INITIAL_SHIPPING_ZONES,
} from "@/lib/shipping/defaults";
import {
  CheckoutDeliveryMode,
  calculateShippingQuote,
} from "@/lib/shipping/calculator";
import {
  SPANISH_PROVINCE_LIST,
  SUPPORTED_COUNTRIES,
  lookupSpanishProvinceByPostalCode,
} from "@/lib/shipping/spain-geography";
import { SkateProductVisual } from "./SkateProductVisual";
import { AuthFormCard } from "./AuthFormCard";
import { SwitchLogo } from "./SwitchLogo";

type CheckoutStep = "cart" | "shipping" | "payment" | "success";

export function FullScreenCheckout() {
  const {
    cart,
    user,
    isCheckoutOpen,
    closeFullScreenOrder,
    updateQuantity,
    removeFromCart,
    clearCart,
    logout,
  } = useShop();

  const [step, setStep] = useState<CheckoutStep>("cart");
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");

  // Dynamic shipping configuration loaded from Supabase
  const [zones, setZones] = useState<ShippingZone[]>(INITIAL_SHIPPING_ZONES);
  const [methods, setMethods] = useState<ShippingMethod[]>(
    INITIAL_SHIPPING_METHODS
  );
  const [deliveryMode, setDeliveryMode] =
    useState<CheckoutDeliveryMode>("home_shipping");
  const [selectedMethodId, setSelectedMethodId] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentMethod>("stripe");

  // Customer contact & home shipping fields
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [countryCode, setCountryCode] = useState("ES");
  const [postalCode, setPostalCode] = useState("");
  const [province, setProvince] = useState("");
  const [provinceManuallyEdited, setProvinceManuallyEdited] = useState(false);
  const [city, setCity] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [floorDoor, setFloorDoor] = useState("");
  const [instructions, setInstructions] = useState("");

  // Stripe card demo fields (digits only)
  const [cardNumber, setCardNumber] = useState("4242424242424242");
  const [cardExpiry, setCardExpiry] = useState("0829");
  const [cardCvc, setCardCvc] = useState("424");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string>("");
  const [showEmailModal, setShowEmailModal] = useState(false);

  // Load latest live shipping zones & rates whenever checkout opens
  useEffect(() => {
    if (!isCheckoutOpen) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/shipping", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          zones?: ShippingZone[];
          methods?: ShippingMethod[];
        };
        if (!cancelled) {
          if (data.zones && data.zones.length > 0) setZones(data.zones);
          if (data.methods) setMethods(data.methods);
        }
      } catch {
        // Keep seeded defaults if offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isCheckoutOpen]);

  // Sync customer name when user logs in
  useEffect(() => {
    if (user && !customerName) {
      setCustomerName(user.full_name || "");
    }
  }, [user, customerName]);

  // Reset step to review when re-opening after completing an order
  useEffect(() => {
    if (!isCheckoutOpen) {
      const t = setTimeout(() => {
        if (completedOrder) {
          setCompletedOrder(null);
          setStep("cart");
        }
      }, 250);
      return () => clearTimeout(t);
    }
  }, [isCheckoutOpen, completedOrder]);

  // Cash payment only available for Recogida en tienda (Bilbao)
  useEffect(() => {
    if (deliveryMode !== "pickup" && payment === "cash") {
      setPayment("stripe");
    }
  }, [deliveryMode, payment]);

  // Exact integer-cent subtotal & discount calculation matching server
  const subtotalCents = useMemo(
    () =>
      cart.reduce(
        (acc, item) => acc + eurToCents(item.product.price_eur) * item.quantity,
        0
      ),
    [cart]
  );

  const discountCents = useMemo(() => {
    if (!appliedPromo) return 0;
    const rate = appliedPromo === "SWITCH15" ? 0.15 : 0.1;
    return Math.round(subtotalCents * rate);
  }, [appliedPromo, subtotalCents]);

  // Live quote calculation with postal code, zone, bulky surcharge & free shipping progress
  const shippingQuote = useMemo(() => {
    return calculateShippingQuote({
      mode: deliveryMode,
      items: cart.map((c) => ({ product: c.product, quantity: c.quantity })),
      discountCents,
      zones,
      methods,
      selectedMethodId,
      destination:
        deliveryMode === "home_shipping"
          ? {
              countryCode,
              postalCode,
              province,
            }
          : undefined,
    });
  }, [
    deliveryMode,
    cart,
    discountCents,
    zones,
    methods,
    selectedMethodId,
    countryCode,
    postalCode,
    province,
  ]);

  const activePickupMethod = useMemo(
    () =>
      methods.find((m) => m.type === "pickup" && m.enabled) || null,
    [methods]
  );

  const activePeninsulaMethod = useMemo(
    () =>
      methods.find(
        (m) =>
          m.type === "home_delivery" &&
          m.enabled &&
          m.code === "peninsula_standard"
      ) ||
      methods.find((m) => m.type === "home_delivery" && m.enabled) ||
      null,
    [methods]
  );

  function handlePostalCodeChange(nextValue: string) {
    const digitsOnly = nextValue.replace(/\D/g, "");
    setPostalCode(digitsOnly);
    setErrorMsg("");
    if (countryCode === "ES") {
      const matched = lookupSpanishProvinceByPostalCode(digitsOnly);
      if (matched && (!province || !provinceManuallyEdited)) {
        setProvince(matched.name);
      }
    }
  }

  function handleCountryChange(nextCountry: string) {
    setCountryCode(nextCountry);
    setPostalCode((prev) => prev.replace(/\D/g, ""));
    setProvince("");
    setProvinceManuallyEdited(false);
    setErrorMsg("");
  }

  function handleApplyPromo(e: React.FormEvent) {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setAppliedPromo(code);
    setErrorMsg("");
  }

  function validateShippingFields(): string | null {
    if (!customerName.trim() || customerName.trim().length < 2) {
      return "Por favor introduce tu nombre y apellidos.";
    }
    if (!/^\d{6,15}$/.test(customerPhone)) {
      return "Por favor introduce un número de teléfono válido (solo dígitos numéricos, entre 6 y 15 números).";
    }
    if (deliveryMode === "home_shipping") {
      if (
        !addressLine.trim() ||
        !city.trim() ||
        !postalCode.trim() ||
        (countryCode === "ES" && !province.trim())
      ) {
        return "Completa todos los campos obligatorios de dirección (país, provincia, localidad, dirección y código postal).";
      }
    }
    if (!shippingQuote.canCheckout || !shippingQuote.method) {
      return (
        shippingQuote.blockReason ||
        "El destino o método de envío seleccionado no está habilitado."
      );
    }
    return null;
  }

  function goToCheckoutStep(targetStep: Exclude<CheckoutStep, "success">) {
    if (step === "success") return;
    setErrorMsg("");

    if (targetStep === "cart" || cart.length === 0) {
      setStep("cart");
      return;
    }

    if (targetStep === "shipping") {
      setStep("shipping");
      return;
    }

    if (targetStep === "payment") {
      const shippingErr = validateShippingFields();
      if (shippingErr) {
        setStep("shipping");
        setErrorMsg(shippingErr);
        return;
      }
      setStep("payment");
    }
  }

  function handleContinueToPayment(e: React.FormEvent) {
    e.preventDefault();
    const shippingErr = validateShippingFields();
    if (shippingErr) {
      setErrorMsg(shippingErr);
      return;
    }
    setErrorMsg("");
    setStep("payment");
  }

  function handleStepBack() {
    setErrorMsg("");
    if (step === "payment") {
      setStep("shipping");
    } else if (step === "shipping") {
      setStep("cart");
    } else if (step === "cart") {
      closeFullScreenOrder();
    }
  }

  // Allow browser Back button / mobile back swipe to step backward inside checkout
  useEffect(() => {
    if (!isCheckoutOpen || step === "success") return;
    window.history.pushState({ switchCheckoutStep: step }, "");
    const onPopState = () => {
      if (step === "payment") {
        setStep("shipping");
      } else if (step === "shipping") {
        setStep("cart");
      } else {
        closeFullScreenOrder();
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [isCheckoutOpen, step, closeFullScreenOrder]);

  async function handleFinalizeOrder(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    if (!user) {
      setErrorMsg("Por favor inicia sesión para procesar el pago.");
      return;
    }

    const shippingErr = validateShippingFields();
    if (shippingErr || !shippingQuote.method) {
      setStep("shipping");
      setErrorMsg(
        shippingErr ||
          "El destino o método de envío seleccionado no está habilitado."
      );
      return;
    }

    setSubmitting(true);
    try {
      // 1. Initialize payment provider session (sandbox/live depending on env keys)
      if (payment === "stripe") {
        const stripeRes = await fetch("/api/checkout/stripe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amountEur: shippingQuote.totalEur,
            orderDraft: { fulfillmentMethod: deliveryMode },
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
          body: JSON.stringify({ amountEur: shippingQuote.totalEur }),
        });
        if (!ppRes.ok) {
          const err = await ppRes.json();
          throw new Error(err.error || "Error conectando con PayPal");
        }
      }

      // 2. Submit order to server (server recalculates & validates all amounts in integer cents)
      const countryEntry = SUPPORTED_COUNTRIES.find(
        (c) => c.code === countryCode
      );

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
          fulfillmentMethod: deliveryMode,
          selectedShippingMethodId: shippingQuote.method.id,
          paymentMethod: payment,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          shippingAddress:
            deliveryMode === "pickup"
              ? {
                  full_name: customerName.trim(),
                  phone: customerPhone.trim(),
                  pickup_store:
                    shippingQuote.method.store_address ||
                    "Switch Skate Shop Bilbao — Calle Esperanza, Bilbao (Tel. 617 663 599)",
                }
              : {
                  full_name: customerName.trim(),
                  phone: customerPhone.trim(),
                  country_code: countryCode,
                  country_name: countryEntry?.name || countryCode,
                  province: province.trim(),
                  city: city.trim(),
                  postal_code: postalCode.trim(),
                  address_line: addressLine.trim(),
                  floor_door: floorDoor.trim(),
                  instructions: instructions.trim(),
                },
          promoCode: appliedPromo || undefined,
          notes: instructions.trim(),
        }),
      });

      const data = (await orderRes.json()) as {
        order?: Order;
        emailPreviewHtml?: string;
        error?: string;
      };

      if (!orderRes.ok || !data.order) {
        throw new Error(data.error || "No se pudo procesar el pedido.");
      }

      setCompletedOrder(data.order);
      setEmailPreviewHtml(data.emailPreviewHtml || "");
      clearCart();
      setStep("success");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Error inesperado al procesar el pedido."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Reusable Free-Shipping Progress Banner
  const renderFreeShippingBanner = () => {
    const fp = shippingQuote.freeShipping;
    if (!fp.applicable || fp.thresholdEur === null) return null;

    return (
      <div
        className={`rounded-2xl p-3.5 border text-xs space-y-2 ${
          fp.unlocked
            ? "bg-neutral-900 border-black text-white"
            : "bg-neutral-50 border-neutral-200 text-[#111111]"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold leading-snug">
            {fp.unlocked ? (
              <>
                🎉 ¡Tienes <strong>envío gratuito</strong> a España peninsular!
              </>
            ) : (
              <>
                Añade{" "}
                <strong className="underline">
                  {formatEur(fp.remainingEur)}
                </strong>{" "}
                más para conseguir <strong>envío GRATIS</strong> (desde{" "}
                {formatEur(fp.thresholdEur)})
              </>
            )}
          </span>
          <Truck
            className={`w-4 h-4 shrink-0 ${
              fp.unlocked ? "text-white" : "text-[#111111]"
            }`}
          />
        </div>
        <div className="h-2 w-full rounded-full bg-neutral-200 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              fp.unlocked ? "bg-white" : "bg-[#111111]"
            }`}
            style={{ width: `${fp.progressPercent}%` }}
          />
        </div>
      </div>
    );
  };

  const showDestinationBlockedWarning =
    deliveryMode === "home_shipping" &&
    !shippingQuote.canCheckout &&
    Boolean(
      postalCode.trim().length > 0 ||
        countryCode !== "ES" ||
        shippingQuote.destinationValidation?.reasonCode === "ZONE_DISABLED"
    );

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
          {/* Top Full-Screen Header Bar (Monochrome Black & White + Official Switch Logo) */}
          <div className="sticky top-0 z-20 bg-[#0D0D0D] text-white border-b border-white/15 px-5 sm:px-10 py-3 sm:py-0 sm:h-20 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 sm:gap-4">
              {step !== "success" ? (
                <button
                  type="button"
                  onClick={handleStepBack}
                  className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>
                    {step === "payment"
                      ? "Volver a Envío"
                      : step === "shipping"
                      ? "Volver al Carrito"
                      : "Seguir comprando"}
                  </span>
                </button>
              ) : null}
              <SwitchLogo
                className="w-10 h-10 hidden sm:flex"
                ringClassName="border border-white/75"
              />
              <div>
                <span className="block font-display font-black text-xs sm:text-base uppercase tracking-wider">
                  {step === "cart" && "PASO 1 · TU CARRITO"}
                  {step === "shipping" && "PASO 2 · DATOS DE ENVÍO"}
                  {step === "payment" && "PASO 3 · MÉTODO DE PAGO"}
                  {step === "success" && "¡PEDIDO CONFIRMADO!"}
                </span>
                <span className="hidden sm:block text-[11px] text-neutral-400">
                  Switch Skate Shop Bilbao · Calle Esperanza · Compra segura en EUR (€)
                </span>
              </div>
            </div>

            {/* Interactive Clickable Stepper Pills: 1. Carrito -> 2. Envío -> 3. Pago */}
            {step !== "success" ? (
              <div className="order-3 lg:order-none w-full lg:w-auto flex items-center justify-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider pt-1 lg:pt-0 border-t border-white/10 lg:border-0">
                <button
                  type="button"
                  onClick={() => goToCheckoutStep("cart")}
                  className={`px-3.5 py-1.5 rounded-full transition-colors ${
                    step === "cart"
                      ? "bg-white text-[#0D0D0D]"
                      : "bg-white/15 hover:bg-white/25 text-white"
                  }`}
                >
                  1. Carrito {step !== "cart" ? "✓" : ""}
                </button>
                <span className="text-white/40">→</span>
                <button
                  type="button"
                  onClick={() => goToCheckoutStep("shipping")}
                  disabled={cart.length === 0}
                  className={`px-3.5 py-1.5 rounded-full transition-colors disabled:opacity-40 ${
                    step === "shipping"
                      ? "bg-white text-[#0D0D0D]"
                      : step === "payment"
                      ? "bg-white/15 hover:bg-white/25 text-white"
                      : "bg-white/10 hover:bg-white/20 text-white/75"
                  }`}
                >
                  2. Envío {step === "payment" ? "✓" : ""}
                </button>
                <span className="text-white/40">→</span>
                <button
                  type="button"
                  onClick={() => goToCheckoutStep("payment")}
                  disabled={cart.length === 0}
                  className={`px-3.5 py-1.5 rounded-full transition-colors disabled:opacity-40 ${
                    step === "payment"
                      ? "bg-white text-[#0D0D0D]"
                      : "bg-white/10 hover:bg-white/20 text-white/75"
                  }`}
                >
                  3. Pago
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={closeFullScreenOrder}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <span>Cerrar</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Main Full-Screen Body */}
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
                {/* STEP 1: CARRITO                                              */}
                {/* ============================================================ */}
                {step === "cart" ? (
                  cart.length === 0 ? (
                    <div className="max-w-lg mx-auto my-16 text-center bg-white rounded-3xl border border-slate-200 p-10 shadow-sm">
                      <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-5">
                        <ShoppingBag className="w-8 h-8" />
                      </div>
                      <h2 className="font-display font-black text-xl uppercase text-[#181F26]">
                        Tu carrito está vacío
                      </h2>
                      <p className="text-sm text-slate-500 mt-2 mb-6">
                        Explora nuestras tablas de skate, gorros skater y setups
                        completos desde Bilbao.
                      </p>
                      <button
                        type="button"
                        onClick={closeFullScreenOrder}
                        className="px-7 py-3.5 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-display font-extrabold text-xs uppercase tracking-wider"
                      >
                        Explorar catálogo
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                      {/* Left 8 cols: Full Product List */}
                      <div className="lg:col-span-8 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h2 className="font-display font-black text-lg sm:text-xl uppercase text-[#181F26]">
                            Productos seleccionados (
                            {cart.reduce((a, b) => a + b.quantity, 0)})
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
                                <SkateProductVisual
                                  product={product}
                                  className="w-20 h-24"
                                />
                              </div>

                              <div className="flex-1 text-center sm:text-left">
                                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                                  <span className="text-[10px] font-bold uppercase tracking-widest text-brand-blue">
                                    {product.subtitle}
                                  </span>
                                  {product.is_bulky ? (
                                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                                      Voluminoso
                                      {product.bulky_surcharge_cents
                                        ? ` (+${formatEur(
                                            centsToEur(
                                              product.bulky_surcharge_cents
                                            )
                                          )})`
                                        : ""}
                                    </span>
                                  ) : null}
                                  {product.shipping_restricted ? (
                                    <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold uppercase">
                                      Solo recogida en Bilbao
                                    </span>
                                  ) : null}
                                </div>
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
                                  onClick={() =>
                                    updateQuantity(product.id, quantity - 1)
                                  }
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
                                  onClick={() =>
                                    updateQuantity(product.id, quantity + 1)
                                  }
                                  className="w-8 h-8 rounded-full bg-white hover:bg-slate-200 flex items-center justify-center text-slate-700 transition-colors"
                                  aria-label="Aumentar cantidad"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Line Total + Remove */}
                              <div className="flex items-center gap-4">
                                <span className="font-display font-black text-base text-[#181F26] min-w-[92px] text-right">
                                  {formatEur(
                                    centsToEur(
                                      eurToCents(product.price_eur) * quantity
                                    )
                                  )}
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

                      {/* Right 4 cols: Summary + Free Shipping Bar + Proceed */}
                      <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm sticky top-28 space-y-5">
                        <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                          Resumen del Carrito
                        </h3>

                        {renderFreeShippingBanner()}

                        {/* Promo Code Box */}
                        <form onSubmit={handleApplyPromo} className="flex gap-2">
                          <div className="relative flex-1">
                            <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={promoInput}
                              onChange={(e) => setPromoInput(e.target.value)}
                              placeholder="Código descuento (ej. NEWSKATER)"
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
                            <span>Código aplicado: {appliedPromo}</span>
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

                        <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
                          <div className="flex items-center justify-between text-slate-600">
                            <span>Subtotal de productos</span>
                            <strong className="text-[#181F26]">
                              {formatEur(shippingQuote.subtotalEur)}
                            </strong>
                          </div>

                          {shippingQuote.discountCents > 0 ? (
                            <div className="flex items-center justify-between text-emerald-600 font-semibold">
                              <span>Descuentos aplicados</span>
                              <span>-{formatEur(shippingQuote.discountEur)}</span>
                            </div>
                          ) : null}

                          <div className="flex items-center justify-between text-slate-600 text-xs">
                            <span>Recogida en tienda (Bilbao)</span>
                            <strong className="text-emerald-700">GRATIS</strong>
                          </div>
                          {activePeninsulaMethod ? (
                            <div className="flex items-center justify-between text-slate-600 text-xs">
                              <span>
                                Envío España peninsular (
                                {activePeninsulaMethod.estimated_days_label})
                              </span>
                              <strong>
                                {shippingQuote.freeShipping.unlocked
                                  ? "GRATIS"
                                  : formatEur(
                                      centsToEur(
                                        activePeninsulaMethod.price_cents
                                      )
                                    )}
                              </strong>
                            </div>
                          ) : null}

                          <div className="pt-4 border-t-2 border-[#181F26] flex items-center justify-between">
                            <span className="font-display font-black text-base uppercase text-[#181F26]">
                              Subtotal neto
                            </span>
                            <span className="font-display font-black text-2xl text-[#181F26]">
                              {formatEur(shippingQuote.netSubtotalEur)}
                            </span>
                          </div>
                        </div>

                        {user ? (
                          <div className="p-3 rounded-2xl bg-neutral-100 border border-neutral-200 text-xs text-neutral-700">
                            Sesión activa como{" "}
                            <strong className="text-brand-blue">
                              {user.email}
                            </strong>
                          </div>
                        ) : (
                          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                            Al pulsar <strong>Proceder a pagar</strong> podrás
                            iniciar sesión con tu correo o con{" "}
                            <strong>Google</strong>.
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => goToCheckoutStep("shipping")}
                          className="w-full py-4 px-6 rounded-full bg-[#111111] hover:bg-neutral-800 text-white font-display font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-md transition-all"
                        >
                          <span>Continuar al Envío</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )
                ) : null}

                {/* ============================================================ */}
                {/* STEP 2: ENVÍO (BILBAO PICKUP / ENVÍO A DOMICILIO)            */}
                {/* ============================================================ */}
                {step === "shipping" ? (
                  <form
                    onSubmit={handleContinueToPayment}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                  >
                    <div className="lg:col-span-8 space-y-8">
                      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
                        <div>
                          <span className="text-[11px] font-display font-bold uppercase tracking-widest text-brand-blue">
                            PASO 2 DE 3 · ENVÍO
                          </span>
                          <h3 className="font-display font-black text-lg uppercase text-[#181F26] mt-1">
                            ¿Prefieres recogida en Bilbao o envío a domicilio?
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* Option A: Home Shipping */}
                          <button
                            type="button"
                            onClick={() => {
                              setDeliveryMode("home_shipping");
                              setSelectedMethodId(null);
                              setErrorMsg("");
                            }}
                            className={`text-left p-5 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                              deliveryMode === "home_shipping"
                                ? "border-[#111111] bg-neutral-50 shadow-sm"
                                : "border-slate-200 hover:border-slate-300 bg-white"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-3">
                                <div
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                    deliveryMode === "home_shipping"
                                      ? "bg-brand-blue text-white"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  <Truck className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-display font-extrabold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                                  {activePeninsulaMethod
                                    ? shippingQuote.freeShipping.unlocked
                                      ? "GRATIS"
                                      : formatEur(
                                          centsToEur(
                                            activePeninsulaMethod.price_cents
                                          )
                                        )
                                    : "Según zona"}
                                </span>
                              </div>
                              <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                                Envío a domicilio
                              </div>
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                {activePeninsulaMethod
                                  ? `España peninsular · Plazo orientativo: ${activePeninsulaMethod.estimated_days_label}`
                                  : "Entrega a domicilio según código postal"}
                              </p>
                            </div>
                          </button>

                          {/* Option B: Store Pickup in Bilbao */}
                          <button
                            type="button"
                            disabled={!activePickupMethod}
                            onClick={() => {
                              setDeliveryMode("pickup");
                              setSelectedMethodId(
                                activePickupMethod?.id ?? null
                              );
                              setErrorMsg("");
                            }}
                            className={`text-left p-5 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                              !activePickupMethod
                                ? "border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed"
                                : deliveryMode === "pickup"
                                ? "border-[#111111] bg-neutral-50 shadow-sm"
                                : "border-slate-200 hover:border-slate-300 bg-white"
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between mb-3">
                                <div
                                  className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                                    deliveryMode === "pickup"
                                      ? "bg-brand-blue text-white"
                                      : "bg-slate-100 text-slate-600"
                                  }`}
                                >
                                  <Store className="w-5 h-5" />
                                </div>
                                <span className="text-xs font-display font-extrabold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full">
                                  {activePickupMethod
                                    ? activePickupMethod.price_cents === 0
                                      ? "GRATIS (0,00 €)"
                                      : formatEur(
                                          centsToEur(
                                            activePickupMethod.price_cents
                                          )
                                        )
                                    : "Deshabilitado"}
                                </span>
                              </div>
                              <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                                {activePickupMethod?.name ||
                                  "Recogida en tienda (Bilbao)"}
                              </div>
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                {activePickupMethod?.estimated_days_label ||
                                  "Recogida gratuita en nuestra tienda de Bilbao"}
                              </p>
                            </div>
                          </button>
                        </div>

                        {/* Contact Details (Required for both modes) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Nombre y apellidos *
                            </label>
                            <input
                              type="text"
                              required
                              value={customerName}
                              onChange={(e) => setCustomerName(e.target.value)}
                              placeholder="Ej. Unai Etxebarria"
                              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              Teléfono *
                            </label>
                            <input
                              type="tel"
                              inputMode="numeric"
                              pattern="[0-9]*"
                              maxLength={15}
                              required
                              value={customerPhone}
                              onChange={(e) =>
                                setCustomerPhone(
                                  e.target.value.replace(/\D/g, "")
                                )
                              }
                              placeholder="600000000"
                              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                            />
                          </div>
                        </div>

                        {/* Dynamic Form: Pickup vs Home Delivery */}
                        {deliveryMode === "pickup" ? (
                          <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-5 space-y-3">
                            <div className="flex items-start gap-3">
                              <MapPin className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                              <div className="space-y-1 text-xs text-slate-700">
                                <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                                  Punto de recogida en Bilbao (Sin dirección de
                                  envío)
                                </div>
                                <p className="font-semibold text-emerald-900">
                                  {activePickupMethod?.store_address ||
                                    "Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao, Bizkaia"}
                                </p>
                                <p className="text-slate-600">
                                  Plazo orientativo:{" "}
                                  <strong>
                                    {activePickupMethod?.estimated_days_label ||
                                      "Listo en 24h laborables"}
                                  </strong>
                                  . Te avisaremos en cuanto esté listo para
                                  recoger.
                                </p>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-slate-700 mb-1">
                                Instrucciones o comentario para tienda (opcional)
                              </label>
                              <input
                                type="text"
                                value={instructions}
                                onChange={(e) =>
                                  setInstructions(e.target.value)
                                }
                                placeholder="Ej. Pasaré por la tarde o montar lija incluida..."
                                className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  País *
                                </label>
                                <select
                                  value={countryCode}
                                  onChange={(e) =>
                                    handleCountryChange(e.target.value)
                                  }
                                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:border-brand-blue"
                                >
                                  {SUPPORTED_COUNTRIES.map((c) => (
                                    <option key={c.code} value={c.code}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Código postal *
                                </label>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  required
                                  maxLength={countryCode === "ES" ? 5 : 10}
                                  value={postalCode}
                                  onChange={(e) =>
                                    handlePostalCodeChange(e.target.value)
                                  }
                                  placeholder={
                                    countryCode === "ES" ? "48005" : "75001"
                                  }
                                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Provincia {countryCode === "ES" ? "*" : ""}
                                </label>
                                {countryCode === "ES" ? (
                                  <select
                                    required
                                    value={province}
                                    onChange={(e) => {
                                      setProvince(e.target.value);
                                      setProvinceManuallyEdited(true);
                                      setErrorMsg("");
                                    }}
                                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:border-brand-blue"
                                  >
                                    <option value="">
                                      Selecciona provincia...
                                    </option>
                                    {SPANISH_PROVINCE_LIST.map((prov) => (
                                      <option key={prov.prefix} value={prov.name}>
                                        {prov.name} ({prov.prefix})
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={province}
                                    onChange={(e) => {
                                      setProvince(e.target.value);
                                      setProvinceManuallyEdited(true);
                                    }}
                                    placeholder="Estado / Región"
                                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                                  />
                                )}
                              </div>
                            </div>

                            {/* Live Zone Validation & Rate Feedback */}
                            {showDestinationBlockedWarning ? (
                              <div
                                role="alert"
                                className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs text-rose-800"
                              >
                                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                  <div className="font-display font-bold uppercase text-rose-900">
                                    Destino no habilitado o código postal no
                                    válido
                                  </div>
                                  <p className="leading-relaxed font-medium">
                                    {shippingQuote.blockReason}
                                  </p>
                                </div>
                              </div>
                            ) : null}

                            {shippingQuote.canCheckout &&
                            shippingQuote.zone &&
                            shippingQuote.method ? (
                              <div className="rounded-2xl bg-neutral-50 border border-neutral-300 p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <div className="flex items-center gap-2 text-slate-800">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                    <span>
                                      Zona verificada:{" "}
                                      <strong>{shippingQuote.zone.name}</strong>{" "}
                                      (
                                      {
                                        shippingQuote.destinationValidation
                                          ?.expectedProvince
                                      }
                                      )
                                    </span>
                                  </div>
                                  <span className="inline-flex items-center gap-1 font-bold text-brand-blue">
                                    <Clock className="w-3.5 h-3.5" />
                                    {shippingQuote.estimatedDaysLabel}
                                  </span>
                                </div>

                                {/* Selector if admin enabled more than 1 method for this zone */}
                                {shippingQuote.availableMethods.length > 1 ? (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                    {shippingQuote.availableMethods.map((m) => {
                                      const active =
                                        shippingQuote.method?.id === m.id;
                                      const isFree =
                                        m.free_shipping_threshold_cents !==
                                          null &&
                                        shippingQuote.netSubtotalCents >=
                                          m.free_shipping_threshold_cents;
                                      return (
                                        <button
                                          key={m.id}
                                          type="button"
                                          onClick={() =>
                                            setSelectedMethodId(m.id)
                                          }
                                          className={`p-3 rounded-xl border text-left text-xs transition-all ${
                                            active
                                              ? "border-brand-blue bg-white shadow-sm"
                                              : "border-slate-200 bg-white/60 hover:bg-white"
                                          }`}
                                        >
                                          <div className="flex items-center justify-between font-bold text-[#181F26]">
                                            <span>{m.name}</span>
                                            <span className="text-emerald-700">
                                              {isFree
                                                ? "GRATIS"
                                                : formatEur(
                                                    centsToEur(m.price_cents)
                                                  )}
                                            </span>
                                          </div>
                                          <div className="text-[11px] text-slate-500 mt-0.5">
                                            {m.estimated_days_label}
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Localidad *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={city}
                                  onChange={(e) => setCity(e.target.value)}
                                  placeholder="Ej. Bilbao"
                                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Dirección (calle y número) *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={addressLine}
                                  onChange={(e) =>
                                    setAddressLine(e.target.value)
                                  }
                                  placeholder="Ej. Gran Vía Don Diego López de Haro 24"
                                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                              <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Piso, puerta (opcional)
                                </label>
                                <input
                                  type="text"
                                  value={floorDoor}
                                  onChange={(e) => setFloorDoor(e.target.value)}
                                  placeholder="Ej. 3º Izq"
                                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                  Instrucciones adicionales (opcional)
                                </label>
                                <input
                                  type="text"
                                  value={instructions}
                                  onChange={(e) =>
                                    setInstructions(e.target.value)
                                  }
                                  placeholder="Portero automático, horario preferido, montaje de lija..."
                                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-brand-blue"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right 4 cols (Step 2 - Envío): Real-Time Summary & Continue to Payment */}
                    <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm sticky top-28 space-y-5">
                      <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                        Resumen de Envío
                      </h3>

                      {renderFreeShippingBanner()}

                      <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal de productos</span>
                          <strong>{formatEur(shippingQuote.subtotalEur)}</strong>
                        </div>

                        {shippingQuote.discountCents > 0 ? (
                          <div className="flex justify-between text-emerald-600 font-semibold">
                            <span>Descuentos aplicados ({appliedPromo})</span>
                            <span>-{formatEur(shippingQuote.discountEur)}</span>
                          </div>
                        ) : null}

                        <div className="flex justify-between text-slate-600">
                          <span>
                            Coste del envío
                            {shippingQuote.method
                              ? ` (${shippingQuote.method.name})`
                              : ""}
                          </span>
                          <strong>
                            {deliveryMode === "home_shipping" &&
                            !shippingQuote.canCheckout &&
                            shippingQuote.destinationValidation?.reasonCode !==
                              "MISSING_POSTAL_CODE" ? (
                              <span className="text-rose-600 text-xs">
                                No disponible
                              </span>
                            ) : shippingQuote.shippingCostCents === 0 ? (
                              <span className="text-emerald-700">
                                0,00 € (GRATIS)
                              </span>
                            ) : (
                              formatEur(shippingQuote.shippingEur)
                            )}
                          </strong>
                        </div>

                        {shippingQuote.bulkySurchargeCents > 0 ? (
                          <div className="flex justify-between text-amber-700 text-xs">
                            <span>Incluye suplemento voluminoso</span>
                            <span>
                              +
                              {formatEur(
                                centsToEur(shippingQuote.bulkySurchargeCents)
                              )}
                            </span>
                          </div>
                        ) : null}

                        {shippingQuote.estimatedDaysLabel ? (
                          <div className="flex justify-between text-slate-500 text-xs">
                            <span>Plazo orientativo</span>
                            <span className="font-semibold text-slate-700">
                              {shippingQuote.estimatedDaysLabel}
                            </span>
                          </div>
                        ) : null}

                        <div className="pt-3 border-t-2 border-[#181F26] flex justify-between items-center">
                          <span className="font-display font-black text-base uppercase text-[#181F26]">
                            TOTAL
                          </span>
                          <span className="font-display font-black text-2xl text-[#181F26]">
                            {formatEur(shippingQuote.totalEur)}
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
                        disabled={!shippingQuote.canCheckout}
                        className="w-full py-4 px-6 rounded-full bg-[#111111] hover:bg-neutral-800 disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-md transition-all"
                      >
                        <span>
                          {!shippingQuote.canCheckout
                            ? deliveryMode === "home_shipping" &&
                              !postalCode.trim()
                              ? "Introduce tu código postal"
                              : "Destino de envío bloqueado"
                            : "Continuar al Pago"}
                        </span>
                        {shippingQuote.canCheckout ? (
                          <ArrowRight className="w-4 h-4" />
                        ) : null}
                      </button>

                      <button
                        type="button"
                        onClick={() => goToCheckoutStep("cart")}
                        className="w-full py-2.5 text-xs font-bold text-slate-600 hover:text-[#181F26] inline-flex items-center justify-center gap-1.5"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver a 1. Carrito</span>
                      </button>
                    </div>
                  </form>
                ) : null}

                {/* ============================================================ */}
                {/* STEP 3: PAGO (CUENTA + MÉTODO DE PAGO + CONFIRMACIÓN)        */}
                {/* ============================================================ */}
                {step === "payment" ? (
                  <form
                    onSubmit={handleFinalizeOrder}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                  >
                    <div className="lg:col-span-8 space-y-6">
                      {/* Selected Shipping Recap Card with quick back-to-shipping button */}
                      <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
                        <div className="flex items-start gap-3 text-xs text-slate-700">
                          {deliveryMode === "pickup" ? (
                            <Store className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <Truck className="w-5 h-5 text-brand-blue shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className="font-display font-extrabold uppercase text-[#181F26]">
                              {shippingQuote.method?.name ||
                                (deliveryMode === "pickup"
                                  ? "Recogida en tienda (Bilbao)"
                                  : "Envío a domicilio")}
                            </div>
                            <div className="text-slate-500 mt-0.5">
                              {deliveryMode === "pickup" ? (
                                <>
                                  {customerName} · Tel. {customerPhone} ·{" "}
                                  {activePickupMethod?.store_address ||
                                    "Bilbao"}
                                </>
                              ) : (
                                <>
                                  {customerName} · {addressLine}
                                  {floorDoor ? `, ${floorDoor}` : ""} ·{" "}
                                  {postalCode} {city} ({province})
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => goToCheckoutStep("shipping")}
                          className="text-xs font-bold text-brand-blue hover:underline shrink-0"
                        >
                          Modificar envío
                        </button>
                      </div>

                      {/* Account Verification / Auth Gate only at Payment time */}
                      {!user ? (
                        <div className="py-2">
                          <AuthFormCard
                            title="Inicia sesión para procesar el pago"
                            subtitle="Entra con tu correo, crea una cuenta o accede rápido con Google para confirmar el pedido."
                          />
                        </div>
                      ) : (
                        <>
                          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
                            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700">
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                              <span>
                                Comprando como{" "}
                                <strong>{user.full_name}</strong> (
                                <span className="text-brand-blue font-semibold">
                                  {user.email}
                                </span>
                                )
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => void logout()}
                              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-rose-600"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>Cambiar cuenta</span>
                            </button>
                          </div>

                      {/* PAYMENT METHODS */}
                      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
                        <div>
                          <span className="text-[11px] font-display font-bold uppercase tracking-widest text-brand-blue">
                            PASO 3 DE 3 · PAGO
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
                                ? "border-[#111111] bg-neutral-50"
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
                                ? "border-[#111111] bg-neutral-50"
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
                              Pago rápido con PayPal
                            </p>
                          </button>

                          {/* EFECTIVO (ONLY STORE PICKUP BILBAO) */}
                          {deliveryMode === "pickup" ? (
                            <button
                              type="button"
                              onClick={() => setPayment("cash")}
                              className={`text-left p-5 rounded-2xl border-2 transition-all ${
                                payment === "cash"
                                  ? "border-[#111111] bg-neutral-50"
                                  : "border-slate-200 hover:border-slate-300"
                              }`}
                            >
                              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3">
                                <Banknote className="w-5 h-5" />
                              </div>
                              <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                                Efectivo en tienda
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                Paga al recoger tu pedido en Bilbao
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
                                Solo disponible para Recogida en tienda (Bilbao)
                              </p>
                            </div>
                          )}
                        </div>

                        {payment === "stripe" ? (
                          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                Datos de Tarjeta · Demo / Sandbox
                              </span>
                              <span className="text-[11px] font-semibold text-indigo-600">
                                Cifrado SSL
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="sm:col-span-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  maxLength={19}
                                  value={cardNumber}
                                  onChange={(e) =>
                                    setCardNumber(
                                      e.target.value.replace(/\D/g, "")
                                    )
                                  }
                                  placeholder="Número de tarjeta (solo dígitos)"
                                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                                />
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  maxLength={4}
                                  value={cardExpiry}
                                  onChange={(e) =>
                                    setCardExpiry(
                                      e.target.value.replace(/\D/g, "")
                                    )
                                  }
                                  placeholder="MMAA"
                                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                                />
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  pattern="[0-9]*"
                                  maxLength={4}
                                  value={cardCvc}
                                  onChange={(e) =>
                                    setCardCvc(
                                      e.target.value.replace(/\D/g, "")
                                    )
                                  }
                                  placeholder="CVC"
                                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900"
                                />
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {payment === "paypal" ? (
                          <div className="p-4 rounded-2xl bg-[#003087]/5 border border-[#003087]/20 text-xs text-slate-700">
                            Se registrará el importe exacto de{" "}
                            <strong>{formatEur(shippingQuote.totalEur)}</strong>{" "}
                            validado en servidor mediante PayPal.
                          </div>
                        ) : null}

                        {payment === "cash" ? (
                          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                            Abonarás{" "}
                            <strong>{formatEur(shippingQuote.totalEur)}</strong>{" "}
                            en el mostrador de Switch Skate Shop Bilbao al
                            recoger tu pedido.
                          </div>
                        ) : null}
                      </div>
                        </>
                      )}
                    </div>

                    {/* Right 4 cols: Real-Time Cart & Shipping Breakdown */}
                    <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm sticky top-28 space-y-5">
                      <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                        Resumen Definitivo
                      </h3>

                      {renderFreeShippingBanner()}

                      <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 pr-1">
                        {cart.map(({ product, quantity }) => (
                          <div
                            key={product.id}
                            className="py-2.5 flex items-center justify-between text-xs gap-2"
                          >
                            <span className="text-slate-700 font-medium">
                              {quantity}× {product.name}
                            </span>
                            <strong className="text-slate-900 shrink-0">
                              {formatEur(
                                centsToEur(
                                  eurToCents(product.price_eur) * quantity
                                )
                              )}
                            </strong>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-2.5 text-sm border-t border-slate-100 pt-4">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal de productos</span>
                          <strong>{formatEur(shippingQuote.subtotalEur)}</strong>
                        </div>

                        {shippingQuote.discountCents > 0 ? (
                          <div className="flex justify-between text-emerald-600 font-semibold">
                            <span>Descuentos aplicados ({appliedPromo})</span>
                            <span>-{formatEur(shippingQuote.discountEur)}</span>
                          </div>
                        ) : null}

                        <div className="flex justify-between text-slate-600">
                          <span>
                            Coste del envío
                            {shippingQuote.method
                              ? ` (${shippingQuote.method.name})`
                              : ""}
                          </span>
                          <strong>
                            {deliveryMode === "home_shipping" &&
                            !shippingQuote.canCheckout &&
                            shippingQuote.destinationValidation?.reasonCode !==
                              "MISSING_POSTAL_CODE" ? (
                              <span className="text-rose-600 text-xs">
                                No disponible
                              </span>
                            ) : shippingQuote.shippingCostCents === 0 ? (
                              <span className="text-emerald-700">
                                0,00 € (GRATIS)
                              </span>
                            ) : (
                              formatEur(shippingQuote.shippingEur)
                            )}
                          </strong>
                        </div>

                        {shippingQuote.bulkySurchargeCents > 0 ? (
                          <div className="flex justify-between text-amber-700 text-xs">
                            <span>Incluye suplemento voluminoso</span>
                            <span>
                              +
                              {formatEur(
                                centsToEur(shippingQuote.bulkySurchargeCents)
                              )}
                            </span>
                          </div>
                        ) : null}

                        {shippingQuote.estimatedDaysLabel ? (
                          <div className="flex justify-between text-slate-500 text-xs">
                            <span>Plazo orientativo</span>
                            <span className="font-semibold text-slate-700">
                              {shippingQuote.estimatedDaysLabel}
                            </span>
                          </div>
                        ) : null}

                        <div className="pt-3 border-t-2 border-[#181F26] flex justify-between items-center">
                          <span className="font-display font-black text-base uppercase text-[#181F26]">
                            TOTAL
                          </span>
                          <span className="font-display font-black text-2xl text-[#181F26]">
                            {formatEur(shippingQuote.totalEur)}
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
                        disabled={submitting || !user || !shippingQuote.canCheckout}
                        className="w-full py-4 px-6 rounded-full bg-[#111111] hover:bg-neutral-800 disabled:opacity-45 disabled:cursor-not-allowed text-white font-display font-black text-xs sm:text-sm uppercase tracking-wider shadow-md transition-all"
                      >
                        {submitting
                          ? "Validando y procesando..."
                          : !user
                          ? "Inicia sesión para pagar"
                          : `Finalizar y Pagar · ${formatEur(
                              shippingQuote.totalEur
                            )}`}
                      </button>

                      <div className="flex items-center justify-between gap-2 pt-1 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => goToCheckoutStep("shipping")}
                          className="inline-flex items-center gap-1 text-slate-600 hover:text-[#181F26]"
                        >
                          <ArrowLeft className="w-3.5 h-3.5" />
                          <span>Volver a 2. Envío</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => goToCheckoutStep("cart")}
                          className="text-brand-blue hover:underline"
                        >
                          Volver a 1. Carrito
                        </button>
                      </div>
                    </div>
                  </form>
                ) : null}

                {/* ============================================================ */}
                {/* STEP 4: ORDER COMPLETED + HONEST STATUS + TRACKING LINK      */}
                {/* ============================================================ */}
                {step === "success" && completedOrder ? (
                  <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg p-7 sm:p-10 text-center space-y-6">
                    <div className="w-16 h-16 rounded-2xl bg-neutral-100 text-[#111111] flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-9 h-9" />
                    </div>

                    <div>
                      <span className="inline-block px-3.5 py-1 rounded-full bg-brand-blue text-white font-display font-bold text-xs uppercase tracking-widest">
                        PEDIDO {completedOrder.order_number}
                      </span>
                      <h2 className="font-display font-black text-2xl sm:text-3xl uppercase text-[#181F26] mt-3">
                        ¡Pedido registrado con éxito!
                      </h2>
                      <p className="text-sm text-slate-600 mt-2">
                        Gracias por confiar en Switch Skate Shop Bilbao,{" "}
                        <strong>{completedOrder.customer_name}</strong>.
                      </p>
                    </div>

                    {/* Honest Notification & Shipping Status Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
                      <div className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-display font-bold uppercase text-brand-blue">
                          <Mail className="w-4 h-4" />
                          <span>
                            {completedOrder.email_sent
                              ? "Confirmación enviada por Email"
                              : "Recibo del Pedido"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {completedOrder.email_sent ? (
                            <>
                              Se ha enviado el correo de confirmación a{" "}
                              <strong>{completedOrder.customer_email}</strong>.
                            </>
                          ) : (
                            <>
                              Tu pedido ha quedado asociado a{" "}
                              <strong>{completedOrder.customer_email}</strong>.
                              (El envío de emails externos está desactivado
                              mientras no se configure{" "}
                              <code>RESEND_API_KEY</code>).
                            </>
                          )}
                        </p>
                        {emailPreviewHtml ? (
                          <button
                            type="button"
                            onClick={() => setShowEmailModal(true)}
                            className="text-[11px] font-bold text-brand-blue underline pt-1"
                          >
                            Ver comprobante HTML del pedido →
                          </button>
                        ) : null}
                      </div>

                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-display font-bold uppercase text-emerald-800">
                          <Package className="w-4 h-4" />
                          <span>
                            Estado:{" "}
                            {SHIPPING_STATUS_LABELS[
                              completedOrder.shipping_status
                            ] || "Pendiente de preparación"}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {completedOrder.shipping_method_name ||
                            FULFILLMENT_LABELS[
                              completedOrder.fulfillment_method
                            ]}
                          {completedOrder.shipping_estimated_days
                            ? ` · Plazo: ${completedOrder.shipping_estimated_days}`
                            : ""}
                        </p>
                        <Link
                          href="/mis-pedidos"
                          onClick={closeFullScreenOrder}
                          className="inline-block text-[11px] font-bold text-emerald-800 underline pt-1"
                        >
                          Consultar estado y seguimiento →
                        </Link>
                      </div>
                    </div>

                    {/* Immutable Snapshot Receipt */}
                    <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 text-left space-y-2 text-xs sm:text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Entrega:</span>
                        <strong className="text-slate-900">
                          {completedOrder.shipping_method_name ||
                            FULFILLMENT_LABELS[
                              completedOrder.fulfillment_method
                            ]}
                        </strong>
                      </div>
                      {completedOrder.fulfillment_method === "pickup" ? (
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 shrink-0">
                            Tienda:
                          </span>
                          <span className="text-slate-800 text-right font-medium">
                            {completedOrder.shipping_address.pickup_store}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-500 shrink-0">
                            Destino:
                          </span>
                          <span className="text-slate-800 text-right font-medium">
                            {completedOrder.shipping_address.address_line}
                            {completedOrder.shipping_address.floor_door
                              ? `, ${completedOrder.shipping_address.floor_door}`
                              : ""}
                            {" · "}
                            {completedOrder.shipping_address.postal_code}{" "}
                            {completedOrder.shipping_address.city} (
                            {completedOrder.shipping_address.province})
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-slate-500">Subtotal:</span>
                        <strong>{formatEur(completedOrder.subtotal_eur)}</strong>
                      </div>
                      {completedOrder.discount_eur > 0 ? (
                        <div className="flex justify-between text-emerald-700">
                          <span>Descuento:</span>
                          <strong>
                            -{formatEur(completedOrder.discount_eur)}
                          </strong>
                        </div>
                      ) : null}
                      <div className="flex justify-between">
                        <span className="text-slate-500">Envío:</span>
                        <strong>
                          {completedOrder.shipping_eur === 0
                            ? "0,00 € (GRATIS)"
                            : formatEur(completedOrder.shipping_eur)}
                        </strong>
                      </div>
                      <div className="flex justify-between pt-2 border-t border-slate-200 text-base font-display font-black text-[#181F26]">
                        <span>Total pagado:</span>
                        <span>{formatEur(completedOrder.total_eur)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <Link
                        href="/mis-pedidos"
                        onClick={closeFullScreenOrder}
                        className="px-6 py-3.5 rounded-full bg-[#181F26] hover:bg-slate-800 text-white font-display font-black text-xs uppercase tracking-wider"
                      >
                        Ver seguimiento de mis pedidos
                      </Link>
                      <button
                        type="button"
                        onClick={closeFullScreenOrder}
                        className="px-7 py-3.5 rounded-full bg-white border-2 border-[#111111] hover:bg-neutral-100 text-[#111111] font-display font-black text-xs uppercase tracking-wider"
                      >
                        Volver a la tienda
                      </button>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Modal Preview of Order Receipt HTML */}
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
                      Comprobante del Pedido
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
                    title="Comprobante del pedido"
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
