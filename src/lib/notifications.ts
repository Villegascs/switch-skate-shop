import { Resend } from "resend";
import {
  Order,
  formatEur,
  FULFILLMENT_LABELS,
  PAYMENT_LABELS,
  SHIPPING_STATUS_LABELS,
} from "./types";
import { addBotLog } from "./store";

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

export function isTelegramConfigured(): boolean {
  return Boolean(
    process.env.TELEGRAM_BOT_TOKEN?.trim() &&
      process.env.TELEGRAM_ADMIN_CHAT_ID?.trim()
  );
}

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

  const methodTitle =
    order.shipping_method_name || FULFILLMENT_LABELS[order.fulfillment_method];

  const addressBlock =
    order.fulfillment_method === "pickup"
      ? `<p style="margin:4px 0;color:#334155;"><strong>Tienda de recogida:</strong> ${
          order.shipping_address.pickup_store ||
          "Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao"
        }</p>`
      : `<p style="margin:4px 0;color:#334155;"><strong>Dirección de envío:</strong> ${
          order.shipping_address.address_line || ""
        }${
          order.shipping_address.floor_door
            ? ` (${order.shipping_address.floor_door})`
            : ""
        }, ${order.shipping_address.postal_code || ""} ${
          order.shipping_address.city || ""
        }, ${order.shipping_address.province || ""} (${
          order.shipping_address.country_name || "España"
        })</p>`;

  const timeframeBlock = order.shipping_estimated_days
    ? `<p style="margin:4px 0;color:#334155;"><strong>Plazo estimado:</strong> ${order.shipping_estimated_days}</p>`
    : "";

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:600px;margin:28px auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="background:linear-gradient(135deg,#134370 0%,#1D5E9A 100%);padding:32px;color:#FFFFFF;text-align:center;">
      <div style="display:inline-block;background:#2CE59B;color:#0F172A;font-weight:800;font-size:12px;padding:6px 14px;border-radius:999px;letter-spacing:1px;text-transform:uppercase;">
        PEDIDO CONFIRMADO · ${order.order_number}
      </div>
      <h1 style="margin:16px 0 6px;font-size:26px;letter-spacing:0.5px;text-transform:uppercase;">
        ¡GRACIAS POR TU COMPRA, ${order.customer_name.toUpperCase()}!
      </h1>
      <p style="margin:0;opacity:0.9;font-size:14px;">
        Ya hemos recibido tu pedido en Switch Skate Shop (Bilbao).
      </p>
    </div>

    <div style="padding:28px 32px;">
      <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:14px;padding:16px 20px;margin-bottom:24px;">
        <p style="margin:4px 0;color:#334155;"><strong>Método de entrega:</strong> ${methodTitle}</p>
        ${addressBlock}
        ${timeframeBlock}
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
          <span>Envío (${methodTitle}):</span>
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
      Switch Skate Shop · Bilbao, España · ${order.customer_email}
    </div>
  </div>
</body>
</html>`;
}

export function buildShippingStatusUpdateEmailHtml(order: Order): string {
  const statusLabel =
    SHIPPING_STATUS_LABELS[order.shipping_status] || order.shipping_status;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://switch-skate-shop.vercel.app";

  const trackingSection =
    order.tracking_number || order.carrier_name
      ? `<div style="background:#F0FDF4;border:1px solid #BBF7D0;border-radius:14px;padding:16px 20px;margin:18px 0;">
          ${
            order.carrier_name
              ? `<p style="margin:4px 0;color:#14532D;"><strong>Transportista:</strong> ${order.carrier_name}</p>`
              : ""
          }
          ${
            order.tracking_number
              ? `<p style="margin:4px 0;color:#14532D;"><strong>Nº de seguimiento:</strong> ${order.tracking_number}</p>`
              : ""
          }
          ${
            order.tracking_url
              ? `<p style="margin:10px 0 0;"><a href="${order.tracking_url}" style="display:inline-block;background:#181F26;color:#2CE59B;text-decoration:none;font-weight:800;padding:10px 20px;border-radius:999px;font-size:12px;text-transform:uppercase;">Seguir envío en transportista</a></p>`
              : ""
          }
        </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:0;background:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:580px;margin:28px auto;background:#FFFFFF;border-radius:20px;overflow:hidden;border:1px solid #E2E8F0;">
    <div style="background:#144675;padding:28px 32px;color:#FFFFFF;text-align:center;">
      <span style="display:inline-block;background:#2CE59B;color:#0F172A;font-weight:800;font-size:11px;padding:5px 14px;border-radius:999px;text-transform:uppercase;">
        ACTUALIZACIÓN DE ENVÍO · ${order.order_number}
      </span>
      <h2 style="margin:14px 0 4px;font-size:22px;text-transform:uppercase;">
        Estado actual: ${statusLabel}
      </h2>
    </div>
    <div style="padding:28px 32px;color:#334155;font-size:14px;line-height:1.6;">
      <p>Hola <strong>${order.customer_name}</strong>,</p>
      <p>El estado de entrega de tu pedido <strong>#${order.order_number}</strong> en Switch Skate Shop Bilbao se ha actualizado a <strong>${statusLabel}</strong>.</p>
      ${trackingSection}
      <p style="margin-top:20px;">
        <a href="${siteUrl}/mis-pedidos" style="display:inline-block;background:#2CE59B;color:#0F172A;text-decoration:none;font-weight:800;padding:12px 24px;border-radius:999px;font-size:12px;text-transform:uppercase;">
          Ver detalle de mi pedido
        </a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

/**
 * Envía el correo de confirmación SOLO si RESEND_API_KEY está configurado.
 * Nunca simula un envío real cuando el servicio no está configurado.
 */
export async function sendOrderConfirmationEmail(order: Order): Promise<{
  sent: boolean;
  mode: "resend" | "not_configured" | "failed";
  html: string;
}> {
  const html = buildOrderEmailHtml(order);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Switch Skate Shop <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, mode: "not_configured", html };
  }

  try {
    const resend = new Resend(apiKey);
    const result = await resend.emails.send({
      from: fromEmail,
      to: [order.customer_email],
      subject: `🛹 Confirmación de pedido ${order.order_number} - Switch Skate Shop Bilbao`,
      html,
    });
    if (result.error) {
      console.error("Resend API error:", result.error);
      return { sent: false, mode: "failed", html };
    }
    return { sent: true, mode: "resend", html };
  } catch (err) {
    console.error("Resend send exception:", err);
    return { sent: false, mode: "failed", html };
  }
}

/**
 * Notifica cambios de estado/seguimiento al cliente SOLO si RESEND_API_KEY está configurado.
 */
export async function sendShippingStatusUpdateEmail(order: Order): Promise<{
  sent: boolean;
  mode: "resend" | "not_configured" | "failed";
  html: string;
}> {
  const html = buildShippingStatusUpdateEmailHtml(order);
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Switch Skate Shop <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, mode: "not_configured", html };
  }

  try {
    const resend = new Resend(apiKey);
    const statusLabel =
      SHIPPING_STATUS_LABELS[order.shipping_status] || order.shipping_status;
    const result = await resend.emails.send({
      from: fromEmail,
      to: [order.customer_email],
      subject: `📦 Tu pedido ${order.order_number} está: ${statusLabel} — Switch Skate Shop`,
      html,
    });
    if (result.error) {
      console.error("Resend shipping status error:", result.error);
      return { sent: false, mode: "failed", html };
    }
    return { sent: true, mode: "resend", html };
  } catch (err) {
    console.error("Resend shipping status exception:", err);
    return { sent: false, mode: "failed", html };
  }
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

  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "Switch Skate Shop <onboarding@resend.dev>";

  if (!apiKey || params.recipients.length === 0) {
    return { sent: false, mode: "demo_preview", html };
  }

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
    return { sent: false, mode: "demo_preview", html };
  }
}

/**
 * Envía alerta a Telegram SOLO si TELEGRAM_BOT_TOKEN y TELEGRAM_ADMIN_CHAT_ID
 * están configurados. Si no lo están, registra el evento interno en el panel
 * pero devuelve `notified: false, mode: "not_configured"`.
 */
export async function notifyAdminViaTelegramBot(order: Order): Promise<{
  notified: boolean;
  mode: "telegram" | "not_configured" | "failed";
  text: string;
}> {
  const itemsSummary = order.items
    .map((i) => `• ${i.quantity}x ${i.product_name} (${formatEur(i.line_total_eur)})`)
    .join("\n");

  const methodTitle =
    order.shipping_method_name || FULFILLMENT_LABELS[order.fulfillment_method];

  const locationLine =
    order.fulfillment_method === "pickup"
      ? `📍 Tienda Bilbao: ${
          order.shipping_address.pickup_store ||
          "Switch Skate Shop Bilbao"
        }`
      : `📍 Destino: ${order.shipping_address.address_line || ""}${
          order.shipping_address.floor_door
            ? ` (${order.shipping_address.floor_door})`
            : ""
        }, ${order.shipping_address.postal_code || ""} ${
          order.shipping_address.city || ""
        } (${order.shipping_address.province || ""})`;

  const text = [
    `🛹 *NUEVO PEDIDO ${order.order_number} — SWITCH SKATE SHOP BILBAO*`,
    `👤 Cliente: ${order.customer_name} (${order.customer_email})`,
    order.customer_phone ? `📞 Tel: ${order.customer_phone}` : null,
    `🚚 Entrega: *${methodTitle}* (${
      order.shipping_eur === 0 ? "GRATIS" : formatEur(order.shipping_eur)
    })`,
    locationLine,
    `💳 Pago: *${PAYMENT_LABELS[order.payment_method]}* (${order.payment_status.toUpperCase()})`,
    `📦 Productos:\n${itemsSummary}`,
    `💰 *TOTAL: ${formatEur(order.total_eur)}*`,
  ]
    .filter(Boolean)
    .join("\n");

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    await addBotLog({
      order_number: order.order_number,
      message: `${text.replace(/\*/g, "")}\n[Registro interno en panel — Telegram no configurado]`,
      channel: "demo_bot",
      delivered: false,
    });
    return { notified: false, mode: "not_configured", text };
  }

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
    return { notified: false, mode: "failed", text };
  } catch (err) {
    console.error("Telegram Bot error:", err);
    return { notified: false, mode: "failed", text };
  }
}
