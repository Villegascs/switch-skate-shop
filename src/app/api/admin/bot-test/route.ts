import { NextResponse } from "next/server";
import { addBotLog } from "@/lib/store";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";

export async function POST() {
  const user = await getSessionUser();
  if (!isStrictAdminUser(user)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  const testMsg =
    "🛹 [TEST BOT] Switch Skate Shop conectado correctamente. Recibirás aquí cada nueva orden en tiempo real.";

  if (botToken && chatId) {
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
        return NextResponse.json({ ok: true, mode: "telegram", log });
      }
    } catch {
      // fall through to demo log
    }
  }

  const log = await addBotLog({
    order_number: "TEST-BOT",
    message: `${testMsg} (Modo Demo activo — configura TELEGRAM_BOT_TOKEN y TELEGRAM_ADMIN_CHAT_ID para recibirlo en tu móvil)`,
    channel: "demo_bot",
    delivered: true,
  });

  return NextResponse.json({ ok: true, mode: "demo_bot", log });
}
