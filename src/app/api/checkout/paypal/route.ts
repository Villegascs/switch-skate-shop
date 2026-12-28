import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/session";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Inicia sesión antes de pagar con PayPal." },
      { status: 401 }
    );
  }

  const { amountEur } = (await req.json()) as { amountEur: number };

  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  const baseUrl =
    process.env.PAYPAL_ENV === "live"
      ? "https://api-m.paypal.com"
      : "https://api-m.sandbox.paypal.com";

  if (!clientId || !clientSecret) {
    return NextResponse.json({
      mode: "demo_sandbox",
      paypalOrderId: `PAYPAL-DEMO-${Date.now()}`,
    });
  }

  try {
    const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
    const tokenRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    const tokenJson = (await tokenRes.json()) as { access_token?: string };

    if (!tokenJson.access_token) {
      throw new Error("Token PayPal inválido");
    }

    const orderRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            amount: {
              currency_code: "EUR",
              value: Number(amountEur).toFixed(2),
            },
            description: "Pedido Switch Skate Shop",
          },
        ],
      }),
    });

    const orderJson = (await orderRes.json()) as { id?: string };
    return NextResponse.json({
      mode: "live_paypal",
      paypalOrderId: orderJson.id,
    });
  } catch (err) {
    console.error("PayPal API error:", err);
    return NextResponse.json(
      { error: "Error conectando con PayPal." },
      { status: 500 }
    );
  }
}
