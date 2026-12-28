import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";
import {
  createOrderRecord,
  getBotLogs,
  getOrders,
  getProducts,
  getPromotionsLog,
  updateOrderStatus,
} from "@/lib/store";
import {
  notifyAdminViaTelegramBot,
  sendOrderConfirmationEmail,
} from "@/lib/notifications";
import {
  FulfillmentMethod,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingAddress,
} from "@/lib/types";

function calculateShippingEur(
  method: FulfillmentMethod,
  subtotalAfterDiscount: number
): number {
  if (method === "pickup") return 0;
  if (method === "delivery") return subtotalAfterDiscount >= 100 ? 0 : 4.5;
  // national_shipping
  return subtotalAfterDiscount >= 120 ? 0 : 6.9;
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
    return NextResponse.json({ orders: allOrders, botLogs });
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
    paymentMethod,
    customerName,
    customerPhone,
    shippingAddress,
    promoCode,
    notes,
  } = body as {
    items: Array<{ productId: string; quantity: number }>;
    fulfillmentMethod: FulfillmentMethod;
    paymentMethod: PaymentMethod;
    customerName?: string;
    customerPhone?: string;
    shippingAddress?: ShippingAddress;
    promoCode?: string;
    notes?: string;
  };

  if (!items || items.length === 0) {
    return NextResponse.json(
      { error: "Tu carrito está vacío." },
      { status: 400 }
    );
  }

  if (!["delivery", "pickup", "national_shipping"].includes(fulfillmentMethod)) {
    return NextResponse.json(
      { error: "Selecciona un método de entrega válido." },
      { status: 400 }
    );
  }

  if (!["stripe", "paypal", "cash"].includes(paymentMethod)) {
    return NextResponse.json(
      { error: "Selecciona un método de pago válido." },
      { status: 400 }
    );
  }

  // Regla de negocio estricta solicitada: Efectivo SOLO aplica si es Pickup o Delivery
  if (paymentMethod === "cash" && fulfillmentMethod === "national_shipping") {
    return NextResponse.json(
      {
        error:
          "El pago en efectivo solo está disponible para Pickup en tienda o Delivery local.",
      },
      { status: 400 }
    );
  }

  const catalog = await getProducts(true);
  const resolvedItems: OrderItem[] = [];
  let subtotal = 0;

  for (const cartEntry of items) {
    const product = catalog.find((p) => p.id === cartEntry.productId);
    if (!product) {
      return NextResponse.json(
        { error: "Uno de los productos seleccionados ya no existe." },
        { status: 400 }
      );
    }
    if (product.stock < cartEntry.quantity) {
      return NextResponse.json(
        {
          error: `Stock insuficiente para ${product.name} (disponibles: ${product.stock}).`,
        },
        { status: 400 }
      );
    }

    const lineTotal = Number((product.price_eur * cartEntry.quantity).toFixed(2));
    subtotal += lineTotal;

    resolvedItems.push({
      id: `item-${product.id}-${Date.now()}`,
      product_id: product.id,
      product_name: product.name,
      product_category: product.category,
      quantity: cartEntry.quantity,
      unit_price_eur: product.price_eur,
      line_total_eur: lineTotal,
    });
  }

  subtotal = Number(subtotal.toFixed(2));

  // Descuentos por código promocional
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

  const discountEur = Number((subtotal * discountRate).toFixed(2));
  const afterDiscount = Math.max(0, subtotal - discountEur);
  const shippingEur = calculateShippingEur(fulfillmentMethod, afterDiscount);
  const totalEur = Number((afterDiscount + shippingEur).toFixed(2));

  const paymentStatus: PaymentStatus =
    paymentMethod === "cash" ? "cash_on_delivery" : "paid";

  const createdOrder = await createOrderRecord({
    user_id: user.id,
    customer_email: user.email, // Siempre al correo de la cuenta con la que inició sesión
    customer_name: customerName?.trim() || user.full_name || user.email.split("@")[0],
    customer_phone: customerPhone?.trim() || "",
    fulfillment_method: fulfillmentMethod,
    shipping_address: shippingAddress || {},
    payment_method: paymentMethod,
    payment_status: paymentStatus,
    order_status: "new",
    subtotal_eur: subtotal,
    shipping_eur: shippingEur,
    discount_eur: discountEur,
    total_eur: totalEur,
    promo_code: discountRate > 0 ? cleanPromo : null,
    notes: notes?.trim() || "",
    email_sent: true,
    bot_notified: true,
    items: resolvedItems,
  });

  // Ejecutar envío de correo Resend + notificación Bot de Telegram en paralelo
  const [emailResult, botResult] = await Promise.all([
    sendOrderConfirmationEmail(createdOrder),
    notifyAdminViaTelegramBot(createdOrder),
  ]);

  return NextResponse.json({
    order: {
      ...createdOrder,
      email_mode: emailResult.mode,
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
  const { orderId, order_status, payment_status } = body as {
    orderId: string;
    order_status?: OrderStatus;
    payment_status?: PaymentStatus;
  };

  if (!orderId) {
    return NextResponse.json({ error: "orderId requerido" }, { status: 400 });
  }

  const updated = await updateOrderStatus(orderId, {
    ...(order_status ? { order_status } : {}),
    ...(payment_status ? { payment_status } : {}),
  });

  return NextResponse.json({ order: updated });
}
