import {
  Order,
  ShippingMethod,
  ShippingProviderCode,
  ShippingZone,
} from "../types";

/**
 * Arquitectura modular de transportistas preparada para conectar Sendcloud,
 * Correos Express, SEUR, MRW o GLS mediante API externa en el futuro sin
 * modificar el checkout ni el modelo de pedidos.
 */
export interface CarrierQuoteRequest {
  zone: ShippingZone;
  method: ShippingMethod;
  postalCode: string;
  countryCode: string;
  netMerchandiseCents: number;
  hasBulkyItems: boolean;
}

export interface CarrierShipmentResult {
  supported: boolean;
  configured: boolean;
  carrierName: string;
  trackingNumber?: string;
  trackingUrl?: string;
  message: string;
}

export interface ShippingCarrierAdapter {
  readonly code: ShippingProviderCode;
  readonly displayName: string;
  isExternalApiConfigured(): boolean;
  buildTrackingUrl(trackingNumber: string): string;
  createExpedition?(order: Order): Promise<CarrierShipmentResult>;
}

class ManualCarrierAdapter implements ShippingCarrierAdapter {
  readonly code: ShippingProviderCode = "manual";
  readonly displayName = "Gestión Manual (Switch Skate Shop Bilbao)";

  isExternalApiConfigured(): boolean {
    return true;
  }

  buildTrackingUrl(): string {
    return "";
  }
}

class SendcloudCarrierAdapter implements ShippingCarrierAdapter {
  readonly code: ShippingProviderCode = "sendcloud";
  readonly displayName = "Sendcloud";

  isExternalApiConfigured(): boolean {
    return Boolean(
      process.env.SENDCLOUD_PUBLIC_KEY && process.env.SENDCLOUD_SECRET_KEY
    );
  }

  buildTrackingUrl(trackingNumber: string): string {
    if (!trackingNumber.trim()) return "";
    return `https://tracking.sendcloud.sc/forward?carrier=&code=${encodeURIComponent(
      trackingNumber.trim()
    )}`;
  }

  async createExpedition(): Promise<CarrierShipmentResult> {
    return {
      supported: true,
      configured: this.isExternalApiConfigured(),
      carrierName: this.displayName,
      message: this.isExternalApiConfigured()
        ? "Conector Sendcloud listo para expedición bajo demanda."
        : "Sendcloud no está conectado todavía (configura SENDCLOUD_PUBLIC_KEY y SENDCLOUD_SECRET_KEY).",
    };
  }
}

class CorreosExpressCarrierAdapter implements ShippingCarrierAdapter {
  readonly code: ShippingProviderCode = "correos_express";
  readonly displayName = "Correos Express";

  isExternalApiConfigured(): boolean {
    return Boolean(
      process.env.CORREOS_EXPRESS_API_USER &&
        process.env.CORREOS_EXPRESS_API_PASSWORD
    );
  }

  buildTrackingUrl(trackingNumber: string): string {
    if (!trackingNumber.trim()) return "";
    return `https://s.correosexpress.com/c?n=${encodeURIComponent(
      trackingNumber.trim()
    )}`;
  }
}

class SeurCarrierAdapter implements ShippingCarrierAdapter {
  readonly code: ShippingProviderCode = "seur";
  readonly displayName = "SEUR";

  isExternalApiConfigured(): boolean {
    return Boolean(process.env.SEUR_API_TOKEN);
  }

  buildTrackingUrl(trackingNumber: string): string {
    if (!trackingNumber.trim()) return "";
    return `https://www.seur.com/livetracking/?segOnlineIdentificador=${encodeURIComponent(
      trackingNumber.trim()
    )}`;
  }
}

class MrwCarrierAdapter implements ShippingCarrierAdapter {
  readonly code: ShippingProviderCode = "mrw";
  readonly displayName = "MRW";

  isExternalApiConfigured(): boolean {
    return Boolean(process.env.MRW_API_USER && process.env.MRW_API_PASSWORD);
  }

  buildTrackingUrl(trackingNumber: string): string {
    if (!trackingNumber.trim()) return "";
    return `https://www.mrw.es/seguimiento_envios/MRW_resultados_consultas.asp?modo=nacional&envio=${encodeURIComponent(
      trackingNumber.trim()
    )}`;
  }
}

class GlsCarrierAdapter implements ShippingCarrierAdapter {
  readonly code: ShippingProviderCode = "gls";
  readonly displayName = "GLS Spain";

  isExternalApiConfigured(): boolean {
    return Boolean(process.env.GLS_API_UID);
  }

  buildTrackingUrl(trackingNumber: string): string {
    if (!trackingNumber.trim()) return "";
    return `https://www.gls-spain.es/es/ayuda/seguimiento-envio/?match=${encodeURIComponent(
      trackingNumber.trim()
    )}`;
  }
}

const ADAPTER_REGISTRY: Record<ShippingProviderCode, ShippingCarrierAdapter> = {
  manual: new ManualCarrierAdapter(),
  sendcloud: new SendcloudCarrierAdapter(),
  correos_express: new CorreosExpressCarrierAdapter(),
  seur: new SeurCarrierAdapter(),
  mrw: new MrwCarrierAdapter(),
  gls: new GlsCarrierAdapter(),
};

export const KNOWN_CARRIERS = [
  { code: "correos_express", label: "Correos Express" },
  { code: "seur", label: "SEUR" },
  { code: "mrw", label: "MRW" },
  { code: "gls", label: "GLS Spain" },
  { code: "sendcloud", label: "Sendcloud" },
  { code: "correos", label: "Correos" },
  { code: "ups", label: "UPS" },
  { code: "dhl", label: "DHL" },
] as const;

export function getCarrierAdapter(
  code: ShippingProviderCode = "manual"
): ShippingCarrierAdapter {
  return ADAPTER_REGISTRY[code] ?? ADAPTER_REGISTRY.manual;
}

export function suggestCarrierTrackingUrl(
  carrierName: string,
  trackingNumber: string
): string {
  const cleanNum = trackingNumber.trim();
  if (!cleanNum) return "";
  const norm = carrierName.trim().toLowerCase();

  if (norm.includes("correos express")) {
    return ADAPTER_REGISTRY.correos_express.buildTrackingUrl(cleanNum);
  }
  if (norm.includes("seur")) {
    return ADAPTER_REGISTRY.seur.buildTrackingUrl(cleanNum);
  }
  if (norm.includes("mrw")) {
    return ADAPTER_REGISTRY.mrw.buildTrackingUrl(cleanNum);
  }
  if (norm.includes("gls")) {
    return ADAPTER_REGISTRY.gls.buildTrackingUrl(cleanNum);
  }
  if (norm.includes("sendcloud")) {
    return ADAPTER_REGISTRY.sendcloud.buildTrackingUrl(cleanNum);
  }
  if (norm === "correos") {
    return `https://www.correos.es/es/es/herramientas/localizador/envios/detalle?tracking-number=${encodeURIComponent(
      cleanNum
    )}`;
  }
  return "";
}
