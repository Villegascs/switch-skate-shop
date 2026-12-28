import { NextRequest, NextResponse } from "next/server";
import { saveContactMessage, upsertCustomerRecord } from "@/lib/store";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { name, email, topic, message, subscribe } = body as {
    name: string;
    email: string;
    topic?: string;
    message: string;
    subscribe?: boolean;
  };

  if (!name || !email || !message) {
    return NextResponse.json(
      { error: "Por favor completa nombre, correo y mensaje." },
      { status: 400 }
    );
  }

  const saved = await saveContactMessage({
    name,
    email,
    topic: topic || "Consulta general",
    message,
  });

  if (subscribe) {
    await upsertCustomerRecord({
      email,
      full_name: name,
      accepts_marketing: true,
    });
  }

  return NextResponse.json({ ok: true, message: saved });
}
