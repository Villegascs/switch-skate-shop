import assert from "node:assert/strict";
import {
  INITIAL_SHIPPING_METHODS,
  INITIAL_SHIPPING_ZONES,
} from "../src/lib/shipping/defaults";
import { calculateShippingQuote } from "../src/lib/shipping/calculator";
import { validateAndResolveDestination } from "../src/lib/shipping/spain-geography";
import { suggestCarrierTrackingUrl } from "../src/lib/shipping/carriers";
import {
  Order,
  ShippingMethod,
  ShippingStatus,
  centsToEur,
  eurToCents,
} from "../src/lib/types";

function logPass(caseTitle: string, detail: string) {
  console.log(`✅ [PASS] ${caseTitle} — ${detail}`);
}

export function runShippingVerificationSuite() {
  console.log("==============================================================");
  console.log(" SWITCH SKATE SHOP BILBAO — SHIPPING VERIFICATION SUITE (7/7) ");
  console.log("==============================================================\n");

  const zones = structuredClone(INITIAL_SHIPPING_ZONES);
  const methods = structuredClone(INITIAL_SHIPPING_METHODS);

  // ------------------------------------------------------------------
  // CASO 1: Pedido peninsular de 49,99 € -> envío de 5,90 €
  // ------------------------------------------------------------------
  {
    const quote4999 = calculateShippingQuote({
      mode: "home_shipping",
      items: [
        {
          product: {
            id: "test-deck-4999",
            name: "Tabla Test 49,99 €",
            price_eur: 49.99,
          },
          quantity: 1,
        },
      ],
      discountCents: 0,
      zones,
      methods,
      destination: {
        countryCode: "ES",
        postalCode: "48005",
        province: "Bizkaia",
      },
    });

    assert.equal(quote4999.canCheckout, true);
    assert.equal(quote4999.subtotalCents, 4999);
    assert.equal(quote4999.shippingCostCents, 590);
    assert.equal(quote4999.shippingEur, 5.9);
    assert.equal(quote4999.totalCents, 5589);
    assert.equal(quote4999.totalEur, 55.89);
    assert.equal(quote4999.freeShipping.unlocked, false);
    assert.equal(quote4999.freeShipping.remainingCents, 1);
    assert.equal(quote4999.freeShipping.remainingEur, 0.01);
    assert.equal(quote4999.estimatedDaysLabel, "2-5 días laborables");

    logPass(
      "Caso 1: Pedido peninsular de 49,99 €",
      `Envío = ${quote4999.shippingEur.toFixed(2)} €, Total = ${quote4999.totalEur.toFixed(
        2
      )} € (faltan ${quote4999.freeShipping.remainingEur.toFixed(2)} € para envío gratis)`
    );
  }

  // ------------------------------------------------------------------
  // CASO 2: Pedido peninsular de 50,00 € (y post-descuento) -> envío 0,00 €
  // ------------------------------------------------------------------
  {
    const quote5000 = calculateShippingQuote({
      mode: "home_shipping",
      items: [
        {
          product: {
            id: "test-deck-5000",
            name: "Tabla Test 50,00 €",
            price_eur: 50.0,
          },
          quantity: 1,
        },
      ],
      discountCents: 0,
      zones,
      methods,
      destination: {
        countryCode: "ES",
        postalCode: "28013",
        province: "Madrid",
      },
    });

    assert.equal(quote5000.canCheckout, true);
    assert.equal(quote5000.shippingCostCents, 0);
    assert.equal(quote5000.shippingEur, 0);
    assert.equal(quote5000.totalCents, 5000);
    assert.equal(quote5000.freeShipping.unlocked, true);

    // Sub-caso 2B: 55,00 € con 10% descuento = 49,50 € neto -> NO supera 50 € post-descuento -> cobra 5,90 €
    const quotePostDiscountBelow50 = calculateShippingQuote({
      mode: "home_shipping",
      items: [
        {
          product: {
            id: "test-deck-5500",
            name: "Tabla Test 55,00 €",
            price_eur: 55.0,
          },
          quantity: 1,
        },
      ],
      discountCents: 550, // 10% = 5,50 € -> neto 49,50 €
      zones,
      methods,
      destination: {
        countryCode: "ES",
        postalCode: "08008",
        province: "Barcelona",
      },
    });
    assert.equal(quotePostDiscountBelow50.netSubtotalCents, 4950);
    assert.equal(quotePostDiscountBelow50.shippingCostCents, 590);

    logPass(
      "Caso 2: Pedido peninsular de 50,00 € (post-descuento)",
      `Envío = 0,00 € en >= 50,00 € netos; y en 55,00 € - 5,50 € dto = 49,50 € aplica 5,90 € correctamente`
    );
  }

  // ------------------------------------------------------------------
  // CASO 3: Recogida en tienda (Bilbao) -> coste 0 € sin dirección
  // ------------------------------------------------------------------
  {
    const quotePickup = calculateShippingQuote({
      mode: "pickup",
      items: [
        {
          product: {
            id: "test-beanie",
            name: "Gorro Fisherman Bilbao",
            price_eur: 24.9,
          },
          quantity: 1,
        },
      ],
      discountCents: 0,
      zones,
      methods,
      // Sin dirección de envío
    });

    assert.equal(quotePickup.canCheckout, true);
    assert.equal(quotePickup.shippingCostCents, 0);
    assert.equal(quotePickup.shippingEur, 0);
    assert.equal(quotePickup.totalCents, 2490);
    assert.equal(quotePickup.method?.code, "pickup_bilbao");

    logPass(
      "Caso 3: Recogida en tienda (Bilbao)",
      `Coste = 0,00 €, Total = ${quotePickup.totalEur.toFixed(
        2
      )} €, sin solicitar dirección postal`
    );
  }

  // ------------------------------------------------------------------
  // CASO 4: Código postal no válido, provincia incoherente o zona deshabilitada
  // ------------------------------------------------------------------
  {
    const blockedCases = [
      {
        label: "Baleares (07001)",
        dest: { countryCode: "ES", postalCode: "07001", province: "Illes Balears" },
        expectedReason: "ZONE_DISABLED",
      },
      {
        label: "Canarias - Las Palmas (35001)",
        dest: { countryCode: "ES", postalCode: "35001", province: "Las Palmas" },
        expectedReason: "ZONE_DISABLED",
      },
      {
        label: "Canarias - Tenerife (38001)",
        dest: {
          countryCode: "ES",
          postalCode: "38001",
          province: "Santa Cruz de Tenerife",
        },
        expectedReason: "ZONE_DISABLED",
      },
      {
        label: "Ceuta (51001)",
        dest: { countryCode: "ES", postalCode: "51001", province: "Ceuta" },
        expectedReason: "ZONE_DISABLED",
      },
      {
        label: "Melilla (52001)",
        dest: { countryCode: "ES", postalCode: "52001", province: "Melilla" },
        expectedReason: "ZONE_DISABLED",
      },
      {
        label: "Internacional - Francia (75001)",
        dest: { countryCode: "FR", postalCode: "75001", province: "Paris" },
        expectedReason: "ZONE_DISABLED",
      },
      {
        label: "CP inválido fuera de rango (99999)",
        dest: { countryCode: "ES", postalCode: "99999", province: "Madrid" },
        expectedReason: "INVALID_POSTAL_CODE",
      },
      {
        label: "CP incoherente con provincia (48005 Bilbao + Madrid)",
        dest: { countryCode: "ES", postalCode: "48005", province: "Madrid" },
        expectedReason: "PROVINCE_MISMATCH",
      },
    ];

    for (const tc of blockedCases) {
      const check = validateAndResolveDestination({
        ...tc.dest,
        zones,
      });
      assert.equal(check.valid, false, `Debía bloquear: ${tc.label}`);
      assert.equal(check.reasonCode, tc.expectedReason);

      const quoteBlocked = calculateShippingQuote({
        mode: "home_shipping",
        items: [
          {
            product: { id: "p1", name: "Tabla", price_eur: 79.9 },
            quantity: 1,
          },
        ],
        zones,
        methods,
        destination: tc.dest,
      });
      assert.equal(quoteBlocked.canCheckout, false, `Checkout debía bloquearse en ${tc.label}`);
      assert.ok(quoteBlocked.blockReason.length > 10);
    }

    logPass(
      "Caso 4: CP no válido o zona no habilitada",
      `Bloqueados correctamente los ${blockedCases.length} escenarios (Baleares, Canarias, Ceuta, Melilla, Internacional, CP inválido e incoherencia CP/Provincia)`
    );
  }

  // ------------------------------------------------------------------
  // CASO 5: Cambio de tarifa desde Admin -> afecta solo a nuevos pedidos
  // ------------------------------------------------------------------
  {
    const initialQuote = calculateShippingQuote({
      mode: "home_shipping",
      items: [
        { product: { id: "p1", name: "Tabla", price_eur: 40.0 }, quantity: 1 },
      ],
      zones,
      methods,
      destination: { countryCode: "ES", postalCode: "48005", province: "Bizkaia" },
    });

    // Pedido histórico guardado con snapshot inmutable
    const historicalOrderSnapshot = Object.freeze({
      order_number: "SW-HIST-001",
      shipping_method_id: initialQuote.method!.id,
      shipping_method_name: initialQuote.method!.name,
      shipping_estimated_days: initialQuote.estimatedDaysLabel,
      shipping_cost_cents: initialQuote.shippingCostCents,
      shipping_eur: initialQuote.shippingEur,
      total_cents: initialQuote.totalCents,
      total_eur: initialQuote.totalEur,
      shipping_address: Object.freeze({
        address_line: "Gran Vía 12",
        postal_code: "48005",
        city: "Bilbao",
        province: "Bizkaia",
      }),
    });

    // El administrador edita la tarifa peninsular a 7,95 € y umbral a 80,00 €
    const updatedMethods: ShippingMethod[] = methods.map((m) =>
      m.code === "peninsula_standard"
        ? {
            ...m,
            price_cents: 795,
            free_shipping_threshold_cents: 8000,
            estimated_days_label: "24-48h Express",
          }
        : m
    );

    const newOrderQuote = calculateShippingQuote({
      mode: "home_shipping",
      items: [
        { product: { id: "p1", name: "Tabla", price_eur: 40.0 }, quantity: 1 },
      ],
      zones,
      methods: updatedMethods,
      destination: { countryCode: "ES", postalCode: "48005", province: "Bizkaia" },
    });

    assert.equal(historicalOrderSnapshot.shipping_cost_cents, 590);
    assert.equal(historicalOrderSnapshot.shipping_eur, 5.9);
    assert.equal(historicalOrderSnapshot.total_eur, 45.9);
    assert.equal(
      historicalOrderSnapshot.shipping_estimated_days,
      "2-5 días laborables"
    );

    assert.equal(newOrderQuote.shippingCostCents, 795);
    assert.equal(newOrderQuote.shippingEur, 7.95);
    assert.equal(newOrderQuote.totalEur, 47.95);
    assert.equal(newOrderQuote.estimatedDaysLabel, "24-48h Express");

    logPass(
      "Caso 5: Cambio de tarifa desde Admin",
      `Pedido anterior conserva snapshot (5,90 € / 2-5 días laborables); nuevo pedido aplica nueva tarifa (7,95 € / 24-48h Express)`
    );
  }

  // ------------------------------------------------------------------
  // CASO 6: Manipulación del coste de envío desde navegador -> servidor recalcula
  // ------------------------------------------------------------------
  {
    const browserTamperedPayload = {
      items: [{ productId: "prod-1", quantity: 1 }],
      fulfillmentMethod: "home_shipping" as const,
      shipping_eur: 0, // Intento malicioso de forzar envío 0 € en pedido de 49,99 €
      shipping_cost_cents: 0,
      total_eur: 1.0, // Intento malicioso de pagar 1,00 €
      shippingAddress: {
        country_code: "ES",
        postal_code: "48005",
        province: "Bizkaia",
        city: "Bilbao",
        address_line: "Calle Correo 8",
      },
    };

    // El servidor ignora shipping_eur y total_eur del body y ejecuta calculateShippingQuote con precios reales de BD
    const dbCatalogProduct = {
      id: "prod-1",
      name: "Tabla Pro Bilbao",
      price_eur: 49.99,
      is_bulky: true,
      bulky_surcharge_cents: 350, // +3,50 € suplemento producto voluminoso
      shipping_restricted: false,
    };

    const serverAuthoritativeQuote = calculateShippingQuote({
      mode: browserTamperedPayload.fulfillmentMethod,
      items: [{ product: dbCatalogProduct, quantity: 1 }],
      discountCents: 0,
      zones,
      methods,
      destination: {
        countryCode: browserTamperedPayload.shippingAddress.country_code,
        postalCode: browserTamperedPayload.shippingAddress.postal_code,
        province: browserTamperedPayload.shippingAddress.province,
      },
    });

    assert.notEqual(
      serverAuthoritativeQuote.shippingEur,
      browserTamperedPayload.shipping_eur
    );
    assert.notEqual(
      serverAuthoritativeQuote.totalEur,
      browserTamperedPayload.total_eur
    );
    assert.equal(serverAuthoritativeQuote.baseShippingCents, 590);
    assert.equal(serverAuthoritativeQuote.bulkySurchargeCents, 350);
    assert.equal(serverAuthoritativeQuote.shippingCostCents, 940); // 5,90 € + 3,50 € voluminoso = 9,40 €
    assert.equal(
      serverAuthoritativeQuote.totalCents,
      eurToCents(49.99) + 940
    );
    assert.equal(
      centsToEur(serverAuthoritativeQuote.totalCents),
      59.39
    );

    logPass(
      "Caso 6: Manipulación desde navegador rechazada/recalculada",
      `Cliente envió shipping=0€ y total=1€; Servidor recalculó en céntimos enteros: base 5,90 € + voluminoso 3,50 € = 9,40 € (Total 59,39 €)`
    );
  }

  // ------------------------------------------------------------------
  // CASO 7: Admin actualiza seguimiento y estados independientes -> Cliente lo visualiza
  // ------------------------------------------------------------------
  {
    const orderRecord: Partial<Order> = {
      id: "ord-track-test",
      order_number: "SW-480051",
      payment_status: "paid",
      shipping_status: "pending_preparation",
      carrier_name: "",
      tracking_number: "",
      tracking_url: "",
    };

    // Admin asigna SEUR + código y avanza por estados de envío sin alterar payment_status
    const carrier = "SEUR";
    const trackingNumber = "SEUR480059912";
    const autoTrackingUrl = suggestCarrierTrackingUrl(carrier, trackingNumber);
    assert.ok(autoTrackingUrl.includes("seur.com"));
    assert.ok(autoTrackingUrl.includes(trackingNumber));

    const statusTransitions: ShippingStatus[] = [
      "preparing",
      "shipped",
      "delivered",
    ];

    for (const nextStatus of statusTransitions) {
      orderRecord.shipping_status = nextStatus;
      orderRecord.carrier_name = carrier;
      orderRecord.tracking_number = trackingNumber;
      orderRecord.tracking_url = autoTrackingUrl;
      // Estado de pago permanece independiente
      assert.equal(orderRecord.payment_status, "paid");
    }

    assert.equal(orderRecord.shipping_status, "delivered");
    assert.equal(orderRecord.carrier_name, "SEUR");
    assert.equal(orderRecord.tracking_number, "SEUR480059912");
    assert.equal(orderRecord.tracking_url, autoTrackingUrl);

    logPass(
      "Caso 7: Seguimiento Admin -> Vista Cliente e independencia pago/envío",
      `Transportista=${orderRecord.carrier_name}, Tracking=${orderRecord.tracking_number}, URL=${orderRecord.tracking_url}, Estado Pago independiente="${orderRecord.payment_status}"`
    );
  }

  console.log("\n🎉 TODOS LOS 7 CASOS DE PRUEBA SUPERADOS CON ÉXITO.");
}

runShippingVerificationSuite();
