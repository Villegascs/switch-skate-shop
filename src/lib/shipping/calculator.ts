import {
  Product,
  ShippingMethod,
  ShippingZone,
  centsToEur,
  eurToCents,
} from "../types";
import {
  DestinationValidationResult,
  validateAndResolveDestination,
} from "./spain-geography";

export type CheckoutDeliveryMode = "pickup" | "home_shipping";

export interface ShippingQuoteItemInput {
  product: Pick<
    Product,
    | "id"
    | "name"
    | "price_eur"
    | "is_bulky"
    | "bulky_surcharge_cents"
    | "shipping_restricted"
  >;
  quantity: number;
}

export interface ShippingQuoteInput {
  mode: CheckoutDeliveryMode;
  items: ShippingQuoteItemInput[];
  discountCents?: number;
  zones: ShippingZone[];
  methods: ShippingMethod[];
  selectedMethodId?: string | null;
  destination?: {
    countryCode?: string;
    postalCode?: string;
    province?: string;
  };
}

export interface FreeShippingProgress {
  applicable: boolean;
  thresholdCents: number | null;
  thresholdEur: number | null;
  remainingCents: number;
  remainingEur: number;
  unlocked: boolean;
  progressPercent: number;
}

export interface ShippingQuoteResult {
  canCheckout: boolean;
  blockReason: string;
  mode: CheckoutDeliveryMode;
  zone: ShippingZone | null;
  method: ShippingMethod | null;
  availableMethods: ShippingMethod[];
  destinationValidation: DestinationValidationResult | null;
  subtotalCents: number;
  discountCents: number;
  netSubtotalCents: number;
  baseShippingCents: number;
  bulkySurchargeCents: number;
  shippingCostCents: number;
  totalCents: number;
  subtotalEur: number;
  discountEur: number;
  netSubtotalEur: number;
  shippingEur: number;
  totalEur: number;
  estimatedDaysLabel: string;
  freeShipping: FreeShippingProgress;
}

export function computeFreeShippingProgress(
  netSubtotalCents: number,
  thresholdCents: number | null | undefined
): FreeShippingProgress {
  if (thresholdCents === null || thresholdCents === undefined || thresholdCents <= 0) {
    return {
      applicable: false,
      thresholdCents: null,
      thresholdEur: null,
      remainingCents: 0,
      remainingEur: 0,
      unlocked: false,
      progressPercent: 0,
    };
  }

  const remainingCents = Math.max(0, thresholdCents - netSubtotalCents);
  const unlocked = netSubtotalCents >= thresholdCents;
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((netSubtotalCents / thresholdCents) * 100))
  );

  return {
    applicable: true,
    thresholdCents,
    thresholdEur: centsToEur(thresholdCents),
    remainingCents,
    remainingEur: centsToEur(remainingCents),
    unlocked,
    progressPercent,
  };
}

/**
 * Calcula los importes exactos en céntimos enteros tanto en cliente (preview)
 * como en servidor (fuente de verdad inmutable al crear el pedido).
 */
export function calculateShippingQuote(
  input: ShippingQuoteInput
): ShippingQuoteResult {
  const subtotalCents = input.items.reduce((acc, entry) => {
    const unitCents = eurToCents(entry.product.price_eur);
    const qty = Math.max(0, Math.floor(entry.quantity));
    return acc + unitCents * qty;
  }, 0);

  const discountCents = Math.min(
    subtotalCents,
    Math.max(0, Math.round(input.discountCents ?? 0))
  );
  const netSubtotalCents = Math.max(0, subtotalCents - discountCents);

  // Reference threshold for free-shipping banner (defaults to active peninsular method threshold)
  const defaultHomeMethod =
    input.methods.find(
      (m) => m.type === "home_delivery" && m.enabled && m.code === "peninsula_standard"
    ) ||
    input.methods.find((m) => m.type === "home_delivery" && m.enabled) ||
    null;

  const hasBulkyItems = input.items.some(
    (entry) => Boolean(entry.product.is_bulky) && entry.quantity > 0
  );
  const productBulkySurchargeCents = input.items.reduce((acc, entry) => {
    if (!entry.product.is_bulky || entry.quantity <= 0) return acc;
    return acc + Math.max(0, Math.round(entry.product.bulky_surcharge_cents ?? 0)) * entry.quantity;
  }, 0);
  const restrictedHomeProduct = input.items.find(
    (entry) => Boolean(entry.product.shipping_restricted) && entry.quantity > 0
  );

  // ========================================================
  // MODE 1: RECOGIDA EN TIENDA (BILBAO) - 0 €, SIN DIRECCIÓN
  // ========================================================
  if (input.mode === "pickup") {
    const pickupMethods = input.methods
      .filter((m) => m.type === "pickup" && m.enabled)
      .sort((a, b) => a.sort_order - b.sort_order);

    const chosenPickup =
      (input.selectedMethodId
        ? pickupMethods.find((m) => m.id === input.selectedMethodId)
        : null) ||
      pickupMethods[0] ||
      null;

    if (!chosenPickup) {
      const totalCents = netSubtotalCents;
      return {
        canCheckout: false,
        blockReason:
          "La recogida en tienda (Bilbao) no está disponible temporalmente.",
        mode: "pickup",
        zone: null,
        method: null,
        availableMethods: [],
        destinationValidation: null,
        subtotalCents,
        discountCents,
        netSubtotalCents,
        baseShippingCents: 0,
        bulkySurchargeCents: 0,
        shippingCostCents: 0,
        totalCents,
        subtotalEur: centsToEur(subtotalCents),
        discountEur: centsToEur(discountCents),
        netSubtotalEur: centsToEur(netSubtotalCents),
        shippingEur: 0,
        totalEur: centsToEur(totalCents),
        estimatedDaysLabel: "",
        freeShipping: computeFreeShippingProgress(
          netSubtotalCents,
          defaultHomeMethod?.free_shipping_threshold_cents ?? null
        ),
      };
    }

    const baseShippingCents = chosenPickup.price_cents;
    const totalCents = netSubtotalCents + baseShippingCents;

    return {
      canCheckout: subtotalCents > 0,
      blockReason: subtotalCents > 0 ? "" : "El carrito está vacío.",
      mode: "pickup",
      zone: null,
      method: chosenPickup,
      availableMethods: pickupMethods,
      destinationValidation: null,
      subtotalCents,
      discountCents,
      netSubtotalCents,
      baseShippingCents,
      bulkySurchargeCents: 0,
      shippingCostCents: baseShippingCents,
      totalCents,
      subtotalEur: centsToEur(subtotalCents),
      discountEur: centsToEur(discountCents),
      netSubtotalEur: centsToEur(netSubtotalCents),
      shippingEur: centsToEur(baseShippingCents),
      totalEur: centsToEur(totalCents),
      estimatedDaysLabel: chosenPickup.estimated_days_label,
      freeShipping: computeFreeShippingProgress(
        netSubtotalCents,
        defaultHomeMethod?.free_shipping_threshold_cents ?? null
      ),
    };
  }

  // ========================================================
  // MODE 2: ENVÍO A DOMICILIO
  // ========================================================
  if (restrictedHomeProduct) {
    return {
      canCheckout: false,
      blockReason: `El producto "${restrictedHomeProduct.product.name}" tiene restricción de envío por volumen y solo admite Recogida en tienda (Bilbao).`,
      mode: "home_shipping",
      zone: null,
      method: null,
      availableMethods: [],
      destinationValidation: null,
      subtotalCents,
      discountCents,
      netSubtotalCents,
      baseShippingCents: 0,
      bulkySurchargeCents: 0,
      shippingCostCents: 0,
      totalCents: netSubtotalCents,
      subtotalEur: centsToEur(subtotalCents),
      discountEur: centsToEur(discountCents),
      netSubtotalEur: centsToEur(netSubtotalCents),
      shippingEur: 0,
      totalEur: centsToEur(netSubtotalCents),
      estimatedDaysLabel: "",
      freeShipping: computeFreeShippingProgress(
        netSubtotalCents,
        defaultHomeMethod?.free_shipping_threshold_cents ?? null
      ),
    };
  }

  const destValidation = validateAndResolveDestination({
    countryCode: input.destination?.countryCode,
    postalCode: input.destination?.postalCode,
    province: input.destination?.province,
    zones: input.zones,
  });

  if (!destValidation.valid || !destValidation.zone) {
    // Before postal code is typed, show provisional peninsular method preview so summary stays informative,
    // while keeping `canCheckout: false` until a valid enabled destination is entered!
    const previewMethod = defaultHomeMethod;
    const previewFree = computeFreeShippingProgress(
      netSubtotalCents,
      previewMethod?.free_shipping_threshold_cents ?? null
    );
    const provisionalBase =
      destValidation.reasonCode === "MISSING_POSTAL_CODE" && previewMethod
        ? previewFree.unlocked
          ? 0
          : previewMethod.price_cents
        : 0;
    const provisionalBulky =
      destValidation.reasonCode === "MISSING_POSTAL_CODE" && previewMethod
        ? productBulkySurchargeCents +
          (hasBulkyItems ? previewMethod.bulky_surcharge_cents : 0)
        : 0;
    const provisionalShipping = provisionalBase + provisionalBulky;

    return {
      canCheckout: false,
      blockReason: destValidation.message,
      mode: "home_shipping",
      zone: destValidation.zone ?? null,
      method: null,
      availableMethods: [],
      destinationValidation: destValidation,
      subtotalCents,
      discountCents,
      netSubtotalCents,
      baseShippingCents: provisionalBase,
      bulkySurchargeCents: provisionalBulky,
      shippingCostCents: provisionalShipping,
      totalCents: netSubtotalCents + provisionalShipping,
      subtotalEur: centsToEur(subtotalCents),
      discountEur: centsToEur(discountCents),
      netSubtotalEur: centsToEur(netSubtotalCents),
      shippingEur: centsToEur(provisionalShipping),
      totalEur: centsToEur(netSubtotalCents + provisionalShipping),
      estimatedDaysLabel: previewMethod?.estimated_days_label ?? "",
      freeShipping: previewFree,
    };
  }

  const zone = destValidation.zone;
  const zoneMethods = input.methods
    .filter((m) => m.type === "home_delivery" && m.zone_id === zone.id && m.enabled)
    .sort((a, b) => a.sort_order - b.sort_order);

  if (zoneMethods.length === 0) {
    return {
      canCheckout: false,
      blockReason: `No hay métodos de envío activos disponibles actualmente para ${zone.name}.`,
      mode: "home_shipping",
      zone,
      method: null,
      availableMethods: [],
      destinationValidation: destValidation,
      subtotalCents,
      discountCents,
      netSubtotalCents,
      baseShippingCents: 0,
      bulkySurchargeCents: 0,
      shippingCostCents: 0,
      totalCents: netSubtotalCents,
      subtotalEur: centsToEur(subtotalCents),
      discountEur: centsToEur(discountCents),
      netSubtotalEur: centsToEur(netSubtotalCents),
      shippingEur: 0,
      totalEur: centsToEur(netSubtotalCents),
      estimatedDaysLabel: "",
      freeShipping: computeFreeShippingProgress(netSubtotalCents, null),
    };
  }

  const chosenMethod =
    (input.selectedMethodId
      ? zoneMethods.find((m) => m.id === input.selectedMethodId)
      : null) || zoneMethods[0];

  const freeProgress = computeFreeShippingProgress(
    netSubtotalCents,
    chosenMethod.free_shipping_threshold_cents
  );

  if (hasBulkyItems && !chosenMethod.allow_bulky) {
    return {
      canCheckout: false,
      blockReason: `El método "${chosenMethod.name}" no admite productos voluminosos para esta zona.`,
      mode: "home_shipping",
      zone,
      method: chosenMethod,
      availableMethods: zoneMethods,
      destinationValidation: destValidation,
      subtotalCents,
      discountCents,
      netSubtotalCents,
      baseShippingCents: 0,
      bulkySurchargeCents: 0,
      shippingCostCents: 0,
      totalCents: netSubtotalCents,
      subtotalEur: centsToEur(subtotalCents),
      discountEur: centsToEur(discountCents),
      netSubtotalEur: centsToEur(netSubtotalCents),
      shippingEur: 0,
      totalEur: centsToEur(netSubtotalCents),
      estimatedDaysLabel: chosenMethod.estimated_days_label,
      freeShipping: freeProgress,
    };
  }

  const baseShippingCents = freeProgress.unlocked ? 0 : chosenMethod.price_cents;
  const methodBulkyCents = hasBulkyItems ? chosenMethod.bulky_surcharge_cents : 0;
  const bulkySurchargeCents = productBulkySurchargeCents + methodBulkyCents;
  const shippingCostCents = baseShippingCents + bulkySurchargeCents;
  const totalCents = netSubtotalCents + shippingCostCents;

  return {
    canCheckout: subtotalCents > 0,
    blockReason: subtotalCents > 0 ? "" : "El carrito está vacío.",
    mode: "home_shipping",
    zone,
    method: chosenMethod,
    availableMethods: zoneMethods,
    destinationValidation: destValidation,
    subtotalCents,
    discountCents,
    netSubtotalCents,
    baseShippingCents,
    bulkySurchargeCents,
    shippingCostCents,
    totalCents,
    subtotalEur: centsToEur(subtotalCents),
    discountEur: centsToEur(discountCents),
    netSubtotalEur: centsToEur(netSubtotalCents),
    shippingEur: centsToEur(shippingCostCents),
    totalEur: centsToEur(totalCents),
    estimatedDaysLabel: chosenMethod.estimated_days_label,
    freeShipping: freeProgress,
  };
}
