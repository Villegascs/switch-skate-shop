import { NextRequest, NextResponse } from "next/server";
import {
  getCustomers,
  getPromotionsLog,
  recordPromotionCampaign,
  upsertCustomerRecord,
} from "@/lib/store";
import { sendPromotionEmails } from "@/lib/notifications";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";

export async function GET() {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const [customers, promotions] = await Promise.all([
    getCustomers(),
    getPromotionsLog(),
  ]);
  return NextResponse.json({ customers, promotions });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (body.action === "add_customer") {
    if (!body.email) {
      return NextResponse.json(
        { error: "El correo del cliente es obligatorio." },
        { status: 400 }
      );
    }
    const customer = await upsertCustomerRecord({
      email: body.email,
      full_name: body.full_name || body.email.split("@")[0],
      phone: body.phone || "",
      city: body.city || "",
      accepts_marketing: true,
    });
    return NextResponse.json({ customer });
  }

  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const {
    subject,
    headline,
    message,
    promoCode,
    discountText,
    recipientEmails,
  } = body as {
    subject: string;
    headline: string;
    message: string;
    promoCode?: string;
    discountText?: string;
    recipientEmails?: string[];
  };

  if (!subject || !headline || !message) {
    return NextResponse.json(
      { error: "Completa el asunto, titular y mensaje de la promoción." },
      { status: 400 }
    );
  }

  const allCustomers = await getCustomers();
  const targetList =
    recipientEmails && recipientEmails.length > 0
      ? recipientEmails
      : allCustomers.filter((c) => c.accepts_marketing).map((c) => c.email);

  const sendResult = await sendPromotionEmails({
    recipients: targetList,
    subject,
    headline,
    message,
    promoCode: promoCode?.trim().toUpperCase() || "",
    discountText: discountText || "",
  });

  const campaign = await recordPromotionCampaign({
    subject,
    headline,
    message,
    promo_code: promoCode?.trim().toUpperCase() || "",
    discount_text: discountText || "",
    recipients_count: targetList.length,
    recipients: targetList,
    mode: sendResult.mode,
  });

  return NextResponse.json({
    campaign,
    previewHtml: sendResult.html,
  });
}
