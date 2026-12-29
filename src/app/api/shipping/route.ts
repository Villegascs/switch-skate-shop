import { NextRequest, NextResponse } from "next/server";
import {
  getProducts,
  getPromotionsLog,
  getShippingMethods,
  getShippingZones,
} from "@/lib/store";
import {
  CheckoutDeliveryMode,
  calculateShippingQuote,
} from "@/lib/shipping/calculator";
import { eurToCents } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const [zones, methods] = await Promise.all([
    getShippingZones(),
    getShippingMethods(),
  ]);

  return NextResponse.json({
    zones,
    methods: methods.filter((m) => m.enabled),
    allMethodsCount: methods.length,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const {
    mode = "home_shipping",
    items = [],
    promoCode,
    selectedMethodId,
    destination,
  } = body as {
    mode?: CheckoutDeliveryMode;
    items?: Array<{ productId: string; quantity: number }>;
    promoCode?: string;
    selectedMethodId?: string | null;
    destination?: {
      countryCode?: string;
      postalCode?: string;
      province?: string;
    };
  };

  const [catalog, zones, methods] = await Promise.all([
    getProducts(true),
    getShippingZones(),
    getShippingMethods(),
  ]);

  const resolvedItems = [];
  let subtotalCents = 0;

  for (const entry of items) {
    const product = catalog.find((p) => p.id === entry.productId);
    if (!product) continue;
    const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
    subtotalCents += eurToCents(product.price_eur) * qty;
    resolvedItems.push({ product, quantity: qty });
  }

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

  const quote = calculateShippingQuote({
    mode: mode === "pickup" ? "pickup" : "home_shipping",
    items: resolvedItems,
    discountCents,
    zones,
    methods,
    selectedMethodId,
    destination,
  });

  return NextResponse.json({ quote });
}
