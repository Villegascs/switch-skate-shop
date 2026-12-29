import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";
import {
  createOrderRecord,
  getBotLogs,
  getOrderById,
  getOrders,
  getProducts,
  getPromotionsLog,
  getShippingMethods,
  getShippingZones,
  updateOrderStatus,
} from "@/lib/store";
import {
  isResendConfigured,
  isTelegramConfigured,
  notifyAdminViaTelegramBot,
  sendOrderConfirmationEmail,
  sendShippingStatusUpdateEmail,
} from "@/lib/notifications";
import {
  CheckoutDeliveryMode,
  calculateShippingQuote,
} from "@/lib/shipping/calculator";
import { suggestCarrierTrackingUrl } from "@/lib/shipping/carriers";
import {
  FulfillmentMethod,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingAddress,
  ShippingStatus,
  centsToEur,
  eurToCents,
} from "@/lib/types";

function mapShippingStatusToLegacyOrderStatus(
  shippingStatus: ShippingStatus
): OrderStatus {
  switch (shippingStatus) {
    case "pending_preparation":
      return "new";
    case "preparing":
      return "preparing";
    case "ready_for_pickup":
      return "ready";
    case "shipped":
      return "shipped";
    case "delivered":
    case "picked_up":
      return "completed";
    case "cancelled":
      return "cancelled";
  }
}

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get("scope");
  const user = await getSessionUser();
  const allOrders = await getOrders();

  if (scope === "admin") {
    if (!isStrictAdminUser(user)) {
      return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    }
    const botLogs = await getBotLogs();
    return NextResponse.json({
      orders: allOrders,
      botLogs,
      servicesConfigured: {
        resend: isResendConfigured(),
        telegram: isTelegramConfigured(),
      },
    });
  }

  if (!user) {
    return NextResponse.json({ orders: [] });
  }

  const myOrders = allOrders.filter(
    (o) =>
      o.user_id === user.id ||
      o.customer_email.toLowerCase() === user.email.toLowerCase()
  );
  return NextResponse.json({ orders: myOrders });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      {
        error:
          "Debes iniciar sesión o crear una cuenta (Email o Google) para procesar el pago.",
      },
      { status: 401 }
    );
  }

  const body = await req.json();
  const {
    items,
    fulfillmentMethod,
    selectedShippingMethodId,
    paymentMethod,
    customerName,
    customerPhone,
    shippingAddress,
    promoCode,
    notes,
  } = body as {
    items: Array<{ productId: string; quantity: number }>;
    fulfillmentMethod: FulfillmentMethod;
    selectedShippingMethodId?: string | null;
    paymentMethod: PaymentMethod;
    customerName?: string;
    customerPhone?: string;
    shippingAddress?: ShippingAddress;
    promoCode?: string;
    notes?: string;
    // Note: Any client-sent shipping_eur / total_eur is intentionally ignored!
  };

  if (!items || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json(
      { error: "Tu carrito está vacío." },
      { status: 400 }
    );
  }

  if (
    !["pickup", "home_shipping", "delivery", "national_shipping"].includes(
      fulfillmentMethod
    )
  ) {
    return NextResponse.json(
      { error: "Selecciona un método de entrega válido." },
      { status: 400 }
    );
  }

  const deliveryMode: CheckoutDeliveryMode =
    fulfillmentMethod === "pickup" ? "pickup" : "home_shipping";

  if (!["stripe", "paypal", "cash"].includes(paymentMethod)) {
    return NextResponse.json(
      { error: "Selecciona un método de pago válido." },
      { status: 400 }
    );
  }

  // Efectivo solo habilitado para Recogida en tienda (Bilbao)
  if (paymentMethod === "cash" && deliveryMode !== "pickup") {
    return NextResponse.json(
      {
        error:
          "El pago en efectivo solo está disponible para Recogida en tienda (Bilbao).",
      },
      { status: 400 }
    );
  }

  const cleanName = (customerName || shippingAddress?.full_name || user.full_name || "").trim();
  const cleanPhone = (customerPhone || shippingAddress?.phone || "").trim();

  if (cleanName.length < 2) {
    return NextResponse.json(
      { error: "Por favor indica tu nombre y apellidos." },
      { status: 400 }
    );
  }

  if (!/^\d{6,15}$/.test(cleanPhone)) {
    return NextResponse.json(
      {
        error:
          "El número de teléfono solo debe contener dígitos numéricos (entre 6 y 15 números).",
      },
      { status: 400 }
    );
  }

  if (deliveryMode === "home_shipping") {
    const addrLine = shippingAddress?.address_line?.trim() || "";
    const city = shippingAddress?.city?.trim() || "";
    const postal = shippingAddress?.postal_code?.trim() || "";
    const province = shippingAddress?.province?.trim() || "";
    const country = (shippingAddress?.country_code || "ES").trim().toUpperCase();

    if (!addrLine || !city || !postal || (country === "ES" && !province)) {
      return NextResponse.json(
        {
          error:
            "Completa todos los datos obligatorios de envío a domicilio (país, provincia, localidad, dirección y código postal).",
        },
        { status: 400 }
      );
    }

    if (!/^\d+$/.test(postal)) {
      return NextResponse.json(
        {
          error: "El código postal solo debe contener dígitos numéricos.",
        },
        { status: 400 }
      );
    }
  }

  const [catalog, zones, methods] = await Promise.all([
    getProducts(true),
    getShippingZones(),
    getShippingMethods(),
  ]);

  const resolvedItems: OrderItem[] = [];
  const quoteItems = [];
  let subtotalCents = 0;

  for (const cartEntry of items) {
    const qty = Math.floor(Number(cartEntry.quantity));
    if (!Number.isFinite(qty) || qty <= 0) {
      return NextResponse.json(
        { error: "Cantidad de producto inválida." },
        { status: 400 }
      );
    }

    const product = catalog.find((p) => p.id === cartEntry.productId);
    if (!product || !product.active) {
      return NextResponse.json(
        { error: "Uno de los productos seleccionados ya no está disponible." },
        { status: 400 }
      );
    }

    if (product.stock < qty) {
      return NextResponse.json(
        {
          error: `Stock insuficiente para ${product.name} (disponibles: ${product.stock}).`,
        },
        { status: 400 }
      );
    }

    const unitCents = eurToCents(product.price_eur);
    const lineCents = unitCents * qty;
    subtotalCents += lineCents;

    quoteItems.push({ product, quantity: qty });
    resolvedItems.push({
      id: `item-${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      product_id: product.id,
      product_name: product.name,
      product_category: product.category,
      quantity: qty,
      unit_price_eur: centsToEur(unitCents),
      line_total_eur: centsToEur(lineCents),
    });
  }

  // Descuentos por código promocional (calculados estrictamente en servidor en céntimos)
  let discountRate = 0;
  const cleanPromo = promoCode?.trim().toUpperCase() || "";
  if (cleanPromo === "NEWSKATER" || cleanPromo === "SWITCH10") {
    discountRate = 0.1;
  } else if (cleanPromo === "SWITCH15") {
    discountRate = 0.15;
  } else if (cleanPromo) {
    const promos = await getPromotionsLog();
    const matched = promos.find(
      (p) => p.promo_code.toUpperCase() === cleanPromo
    );
    if (matched) discountRate = 0.15;
  }

  const discountCents = Math.round(subtotalCents * discountRate);

  // Cálculo y validación autoritativa de envío en servidor
  const quote = calculateShippingQuote({
    mode: deliveryMode,
    items: quoteItems,
    discountCents,
    zones,
    methods,
    selectedMethodId: selectedShippingMethodId,
    destination:
      deliveryMode === "home_shipping"
        ? {
            countryCode: shippingAddress?.country_code || "ES",
            postalCode: shippingAddress?.postal_code || "",
            province: shippingAddress?.province || "",
          }
        : undefined,
  });

  if (!quote.canCheckout || !quote.method) {
    return NextResponse.json(
      {
        error:
          quote.blockReason ||
          "El método o destino de envío seleccionado no está disponible.",
        code: quote.destinationValidation?.reasonCode || "SHIPPING_BLOCKED",
      },
      { status: 400 }
    );
  }

  // Snapshot inmutable de dirección y tarifa aplicada
  const addressSnapshot: ShippingAddress =
    deliveryMode === "pickup"
      ? {
          full_name: cleanName,
          phone: cleanPhone,
          pickup_store:
            quote.method.store_address ||
            "Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao, Bizkaia",
        }
      : {
          full_name: cleanName,
          phone: cleanPhone,
          country_code: quote.destinationValidation?.countryCode || "ES",
          country_name: quote.destinationValidation?.countryName || "España",
          province:
            quote.destinationValidation?.expectedProvince ||
            shippingAddress?.province?.trim() ||
            "",
          city: shippingAddress?.city?.trim() || "",
          postal_code:
            quote.destinationValidation?.normalizedPostalCode ||
            shippingAddress?.postal_code?.trim() ||
            "",
          address_line: shippingAddress?.address_line?.trim() || "",
          floor_door: shippingAddress?.floor_door?.trim() || "",
          instructions:
            shippingAddress?.instructions?.trim() || notes?.trim() || "",
        };

  // Estado de pago independiente del estado de envío
  const paymentStatus: PaymentStatus =
    paymentMethod === "cash" ? "cash_on_delivery" : "paid";
  const initialShippingStatus: ShippingStatus = "pending_preparation";

  let createdOrder = await createOrderRecord({
    user_id: user.id,
    customer_email: user.email,
    customer_name: cleanName,
    customer_phone: cleanPhone,
    fulfillment_method: deliveryMode,
    shipping_address: addressSnapshot,
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    order_status: "new",
    shipping_status: initialShippingStatus,
    shipping_zone_code: quote.zone?.code || "bilbao_store",
    shipping_zone_name: quote.zone?.name || "Tienda Bilbao",
    shipping_method_id: quote.method.id,
    shipping_method_name: quote.method.name,
    shipping_provider_code: quote.method.provider_code,
    shipping_estimated_days: quote.method.estimated_days_label,
    subtotal_cents: quote.subtotalCents,
    discount_cents: quote.discountCents,
    shipping_base_cents: quote.baseShippingCents,
    shipping_bulky_surcharge_cents: quote.bulkySurchargeCents,
    shipping_cost_cents: quote.shippingCostCents,
    total_cents: quote.totalCents,
    subtotal_eur: quote.subtotalEur,
    shipping_eur: quote.shippingEur,
    discount_eur: quote.discountEur,
    total_eur: quote.totalEur,
    carrier_name: "",
    tracking_number: "",
    tracking_url: "",
    promo_code: discountRate > 0 ? cleanPromo : null,
    notes:
      notes?.trim() || shippingAddress?.instructions?.trim() || "",
    email_sent: false,
    bot_notified: false,
    items: resolvedItems,
  });

  // Notificaciones: SOLO se marcan como enviadas si el servicio real está configurado y responde OK
  const [emailResult, botResult] = await Promise.all([
    sendOrderConfirmationEmail(createdOrder),
    notifyAdminViaTelegramBot(createdOrder),
  ]);

  if (emailResult.sent || botResult.notified) {
    const updatedFlags = await updateOrderStatus(createdOrder.id, {
      email_sent: emailResult.sent,
      bot_notified: botResult.notified,
    });
    if (updatedFlags) {
      createdOrder = updatedFlags;
    }
  }

  return NextResponse.json({
    order: {
      ...createdOrder,
      email_sent: emailResult.sent,
      email_mode: emailResult.mode,
      bot_notified: botResult.notified,
      bot_mode: botResult.mode,
    },
    emailPreviewHtml: emailResult.html,
    botNotificationText: botResult.text,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const body = await req.json();
  const {
    orderId,
    order_status,
    payment_status,
    shipping_status,
    carrier_name,
    tracking_number,
    tracking_url,
    notifyCustomer = true,
  } = body as {
    orderId: string;
    order_status?: OrderStatus;
    payment_status?: PaymentStatus;
    shipping_status?: ShippingStatus;
    carrier_name?: string;
    tracking_number?: string;
    tracking_url?: string;
    notifyCustomer?: boolean;
  };

  if (!orderId) {
    return NextResponse.json({ error: "orderId requerido" }, { status: 400 });
  }

  const validShippingStatuses: ShippingStatus[] = [
    "pending_preparation",
    "preparing",
    "shipped",
    "delivered",
    "ready_for_pickup",
    "picked_up",
    "cancelled",
  ];

  if (shipping_status && !validShippingStatuses.includes(shipping_status)) {
    return NextResponse.json(
      { error: "Estado de envío no válido." },
      { status: 400 }
    );
  }

  const existing = await getOrderById(orderId);
  if (!existing) {
    return NextResponse.json(
      { error: "Pedido no encontrado." },
      { status: 404 }
    );
  }

  const nextCarrier =
    carrier_name !== undefined ? carrier_name.trim() : existing.carrier_name || "";
  const nextTrackingNum =
    tracking_number !== undefined
      ? tracking_number.trim()
      : existing.tracking_number || "";
  let nextTrackingUrl =
    tracking_url !== undefined ? tracking_url.trim() : existing.tracking_url || "";

  if (!nextTrackingUrl && nextCarrier && nextTrackingNum) {
    nextTrackingUrl = suggestCarrierTrackingUrl(nextCarrier, nextTrackingNum);
  }

  const nowIso = new Date().toISOString();
  const updates: Parameters<typeof updateOrderStatus>[1] = {
    ...(payment_status ? { payment_status } : {}),
    ...(order_status ? { order_status } : {}),
    ...(shipping_status
      ? {
          shipping_status,
          order_status:
            order_status ?? mapShippingStatusToLegacyOrderStatus(shipping_status),
        }
      : {}),
    ...(carrier_name !== undefined ? { carrier_name: nextCarrier } : {}),
    ...(tracking_number !== undefined ? { tracking_number: nextTrackingNum } : {}),
    ...(tracking_url !== undefined || (!existing.tracking_url && nextTrackingUrl)
      ? { tracking_url: nextTrackingUrl }
      : {}),
  };

  if (shipping_status === "shipped" && !existing.shipped_at) {
    updates.shipped_at = nowIso;
  }
  if (
    (shipping_status === "delivered" || shipping_status === "picked_up") &&
    !existing.delivered_at
  ) {
    updates.delivered_at = nowIso;
  }

  const updated = await updateOrderStatus(orderId, updates);
  if (!updated) {
    return NextResponse.json(
      { error: "No se pudo actualizar el pedido." },
      { status: 500 }
    );
  }

  let notificationResult: {
    sent: boolean;
    mode: "resend" | "not_configured" | "failed" | "skipped";
  } = { sent: false, mode: "skipped" };

  const shippingChanged =
    (shipping_status && shipping_status !== existing.shipping_status) ||
    (tracking_number !== undefined &&
      nextTrackingNum &&
      nextTrackingNum !== existing.tracking_number);

  if (notifyCustomer && shippingChanged) {
    const emailRes = await sendShippingStatusUpdateEmail(updated);
    notificationResult = { sent: emailRes.sent, mode: emailRes.mode };
  }

  return NextResponse.json({
    order: updated,
    notification: notificationResult,
  });
}
