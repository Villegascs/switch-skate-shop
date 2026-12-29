import { NextResponse } from "next/server";
import { addBotLog } from "@/lib/store";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";

export async function POST() {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  const testMsg =
    "🛹 [TEST BOT] Switch Skate Shop Bilbao conectado correctamente. Recibirás aquí cada nueva orden en tiempo real.";

  if (!botToken || !chatId) {
    const log = await addBotLog({
      order_number: "TEST-BOT",
      message:
        "[Telegram no configurado] Configura TELEGRAM_BOT_TOKEN y TELEGRAM_ADMIN_CHAT_ID en las variables de entorno para enviar alertas reales a Telegram.",
      channel: "demo_bot",
      delivered: false,
    });

    return NextResponse.json({
      ok: false,
      configured: false,
      mode: "not_configured",
      log,
    });
  }

  try {
    const res = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: testMsg,
        }),
      }
    );
    if (res.ok) {
      const log = await addBotLog({
        order_number: "TEST-BOT",
        message: testMsg,
        channel: "telegram",
        delivered: true,
      });
      return NextResponse.json({
        ok: true,
        configured: true,
        mode: "telegram",
        log,
      });
    }
  } catch {
    // handle failure below
  }

  return NextResponse.json(
    {
      ok: false,
      configured: true,
      mode: "failed",
      error: "No se pudo conectar con la API de Telegram.",
    },
    { status: 502 }
  );
}
