import { Resend } from "resend";
import {
  Order,
  formatEur,
  FULFILLMENT_LABELS,
  PAYMENT_LABELS,
} from "./types";
import { addBotLog } from "./store";

export function buildOrderEmailHtml(order: Order): string {
  const itemsRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #E8ECF1;font-weight:600;color:#181F26;">
          ${item.product_name} <span style="color:#64748B;font-weight:400;">× ${item.quantity}</span>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #E8ECF1;text-align:right;font-weight:700;color:#181F26;">
          ${formatEur(item.line_total_eur)}
        </td>
      </tr>`
    )
    .join("");

  const addressBlock =
    order.fulfillment_method === "pickup"
      ? `<p style="margin:4px 0;color:#334155;"><strong>Tienda de retiro:</strong> ${
          order.shipping_address.pickup_store || "Switch Flagship Store"
        }</p>`
      : `<p style="margin:4px 0;color:#334155;"><strong>Dirección:</strong> ${
          order.shipping_address.address_line || ""
        }, ${order.shipping_address.postal_code || ""} ${
          order.shipping_address.city || ""
        } (${order.shipping_address.province || ""})</p>`;

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:28px auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="background:linear-gradient(135deg,#134370 0%,#1D5E9A 100%);padding:32px;color:#FFFFFF;text-align:center;">
      <div style="display:inline-block;background:#2CE59B;color:#0F172A;font-weight:800;font-size:12px;padding:6px 14px;border-radius:999px;letter-spacing:1px;text-transform:uppercase;">
        ORDEN CONFIRMADA · ${order.order_number}
      </div>
      <h1 style="margin:16px 0 6px;font-size:26px;letter-spacing:0.5px;text-transform:uppercase;">
        ¡GRACIAS POR TU COMPRA, ${order.customer_name.toUpperCase()}!
      </h1>
      <p style="margin:0;opacity:0.9;font-size:14px;">
        Ya estamos preparando tu pedido en Switch Skate Shop.
      </p>
    </div>

    <div style="padding:28px 32px;">
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:4px 0;color:#334155;"><strong>Modalidad de entrega:</strong> ${
          FULFILLMENT_LABELS[order.fulfillment_method]
        }</p>
        ${addressBlock}
        <p style="margin:4px 0;color:#334155;"><strong>Método de pago:</strong> ${
          PAYMENT_LABELS[order.payment_method]
        }</p>
      </div>

      <h3 style="margin:0 0 12px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#64748B;">
        Resumen de productos
      </h3>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        ${itemsRows}
      </table>

      <div style="margin-top:20px;padding-top:12px;">
        <div style="display:flex;justify-content:space-between;margin:6px 0;color:#475569;font-size:14px;">
          <span>Subtotal:</span>
          <strong>${formatEur(order.subtotal_eur)}</strong>
        </div>
        ${
          order.discount_eur > 0
            ? `<div style="display:flex;justify-content:space-between;margin:6px 0;color:#10B981;font-size:14px;">
                <span>Descuento (${order.promo_code || "PROMO"}):</span>
                <strong>-${formatEur(order.discount_eur)}</strong>
              </div>`
            : ""
        }
        <div style="display:flex;justify-content:space-between;margin:6px 0;color:#475569;font-size:14px;">
          <span>Envío / Entrega:</span>
          <strong>${
            order.shipping_eur === 0 ? "GRATIS" : formatEur(order.shipping_eur)
          }</strong>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:14px;padding-top:14px;border-top:2px solid #181F26;font-size:18px;font-weight:800;color:#181F26;">
          <span>TOTAL</span>
          <span>${formatEur(order.total_eur)}</span>
        </div>
      </div>
    </div>

    <div style="background:#181F26;color:#94A3B8;padding:20px 32px;text-align:center;font-size:12px;">
      Switch Skate Shop · Skateboards, Beanies &amp; Hardware · Enviado automáticamente vía Resend a ${
        order.customer_email
      }
    </div>
  </div>
</body>
</html>`;
}

export async function sendOrderConfirmationEmail(order: Order): Promise<{
  sent: boolean;
  mode: "resend" | "demo_preview";
  html: string;
}> {
  const html = buildOrderEmailHtml(order);
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Switch Skate Shop <onboarding@resend.dev>";

  if (apiKey) {
    try {
      const resend = new Resend(apiKey);
      await resend.emails.send({
        from: fromEmail,
        to: [order.customer_email],
        subject: `🛹 Confirmación de pedido ${order.order_number} - Switch Skate Shop`,
        html,
      });
      return { sent: true, mode: "resend", html };
    } catch (err) {
      console.error("Resend error, falling back to preview:", err);
    }
  }

  return { sent: true, mode: "demo_preview", html };
}

export async function sendPromotionEmails(params: {
  recipients: string[];
  subject: string;
  headline: string;
  message: string;
  promoCode: string;
  discountText: string;
}): Promise<{ sent: boolean; mode: "resend" | "demo_preview"; html: string }> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const html = `<!DOCTYPE html>
<html lang="es">
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:580px;margin:28px auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="background:#1D5E9A;padding:36px 32px;color:#FFFFFF;text-align:center;">
      <span style="display:inline-block;background:#2CE59B;color:#0F172A;font-weight:800;font-size:12px;padding:6px 14px;border-radius:999px;text-transform:uppercase;">
        SWITCH SKATE CREW VIP
      </span>
      <h1 style="margin:18px 0 10px;font-size:28px;text-transform:uppercase;line-height:1.2;">
        ${params.headline}
      </h1>
      ${
        params.discountText
          ? `<p style="margin:0;font-size:15px;color:#BAE6FD;font-weight:600;">${params.discountText}</p>`
          : ""
      }
    </div>
    <div style="padding:32px;text-align:center;">
      <p style="font-size:15px;line-height:1.6;color:#334155;margin:0 0 24px;">
        ${params.message}
      </p>
      ${
        params.promoCode
          ? `<div style="display:inline-block;border:2px dashed #1D5E9A;background:#F0F9FF;padding:14px 28px;border-radius:14px;margin-bottom:24px;">
              <div style="font-size:11px;color:#64748B;text-transform:uppercase;letter-spacing:1px;">CÓDIGO PROMOCIONAL</div>
              <div style="font-size:24px;font-weight:900;color:#1D5E9A;letter-spacing:2px;margin-top:4px;">${params.promoCode}</div>
            </div>`
          : ""
      }
      <div>
        <a href="${siteUrl}/productos" style="display:inline-block;background:#2CE59B;color:#0F172A;text-decoration:none;font-weight:800;padding:14px 30px;border-radius:999px;text-transform:uppercase;font-size:13px;letter-spacing:0.8px;">
          VER CATÁLOGO AHORA
        </a>
      </div>
    </div>
  </div>
</body>
</html>`;

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Switch Skate Shop <onboarding@resend.dev>";

  if (apiKey && params.recipients.length > 0) {
    try {
      const resend = new Resend(apiKey);
      await Promise.all(
        params.recipients.map((email) =>
          resend.emails.send({
            from: fromEmail,
            to: [email],
            subject: params.subject,
            html,
          })
        )
      );
      return { sent: true, mode: "resend", html };
    } catch (err) {
      console.error("Resend promo error:", err);
    }
  }

  return { sent: true, mode: "demo_preview", html };
}

export async function notifyAdminViaTelegramBot(order: Order): Promise<{
  notified: boolean;
  mode: "telegram" | "demo_log";
  text: string;
}> {
  const itemsSummary = order.items
    .map((i) => `• ${i.quantity}x ${i.product_name} (${formatEur(i.line_total_eur)})`)
    .join("\n");

  const locationLine =
    order.fulfillment_method === "pickup"
      ? `📍 Tienda: ${order.shipping_address.pickup_store || "Flagship Store"}`
      : `📍 Destino: ${order.shipping_address.address_line || ""}, ${
          order.shipping_address.city || ""
        } (${order.shipping_address.postal_code || ""})`;

  const text = [
    `🛹 *NUEVA ORDEN ${order.order_number} — SWITCH SKATE SHOP*`,
    `👤 Cliente: ${order.customer_name} (${order.customer_email})`,
    order.customer_phone ? `📞 Tel: ${order.customer_phone}` : null,
    `🚚 Entrega: *${FULFILLMENT_LABELS[order.fulfillment_method]}*`,
    locationLine,
    `💳 Pago: *${PAYMENT_LABELS[order.payment_method]}* (${order.payment_status.toUpperCase()})`,
    `📦 Productos:\n${itemsSummary}`,
    `💰 *TOTAL: ${formatEur(order.total_eur)}*`,
  ]
    .filter(Boolean)
    .join("\n");

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

  if (botToken && chatId) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${botToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            parse_mode: "Markdown",
          }),
        }
      );
      if (res.ok) {
        await addBotLog({
          order_number: order.order_number,
          message: text.replace(/\*/g, ""),
          channel: "telegram",
          delivered: true,
        });
        return { notified: true, mode: "telegram", text };
      }
    } catch (err) {
      console.error("Telegram Bot error:", err);
    }
  }

  await addBotLog({
    order_number: order.order_number,
    message: text.replace(/\*/g, ""),
    channel: "demo_bot",
    delivered: true,
  });

  return { notified: true, mode: "demo_log", text };
}
