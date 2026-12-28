import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getSessionUser } from "@/lib/session";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Inicia sesión antes de pagar con Stripe." },
      { status: 401 }
    );
  }

  const body = await req.json();
  const { amountEur, orderDraft } = body as {
    amountEur: number;
    orderDraft?: Record<string, unknown>;
  };

  const stripeSecret = process.env.STRIPE_SECRET_KEY;

  if (!stripeSecret) {
    // Modo Sandbox/Demo interactivo mientras se configuran las claves reales en .env.local
    return NextResponse.json({
      mode: "demo_sandbox",
      clientReference: `pi_demo_${Date.now()}`,
    });
  }

  try {
    const stripe = new Stripe(stripeSecret);
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(Number(amountEur) * 100),
      currency: "eur",
      receipt_email: user.email,
      metadata: {
        user_email: user.email,
        fulfillment: String(orderDraft?.fulfillmentMethod || ""),
      },
    });

    return NextResponse.json({
      mode: "live_stripe",
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (err) {
    console.error("Stripe error:", err);
    return NextResponse.json(
      { error: "No se pudo iniciar el pago con Stripe." },
      { status: 500 }
    );
  }
}
