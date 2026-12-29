export type ProductCategory = "skateboards" | "gorros" | "completos" | "accesorios";

export type FulfillmentMethod =
  | "pickup"
  | "home_shipping"
  | "delivery"
  | "national_shipping";

export type PaymentMethod = "stripe" | "paypal" | "cash";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "cash_on_delivery"
  | "failed"
  | "refunded";

export type OrderStatus =
  | "new"
  | "preparing"
  | "ready"
  | "shipped"
  | "completed"
  | "cancelled";

export type ShippingStatus =
  | "pending_preparation"
  | "preparing"
  | "shipped"
  | "delivered"
  | "ready_for_pickup"
  | "picked_up"
  | "cancelled";

export type ShippingProviderCode =
  | "manual"
  | "sendcloud"
  | "correos_express"
  | "seur"
  | "mrw"
  | "gls";

export interface ShippingZone {
  id: string;
  code: string;
  name: string;
  country_codes: string[];
  postal_prefixes: string[];
  enabled: boolean;
  blocked_message: string;
  sort_order: number;
  updated_at?: string;
}

export interface ShippingMethod {
  id: string;
  zone_id: string | null;
  code: string;
  type: "pickup" | "home_delivery";
  provider_code: ShippingProviderCode;
  name: string;
  description: string;
  store_address: string;
  price_cents: number;
  free_shipping_threshold_cents: number | null;
  bulky_surcharge_cents: number;
  allow_bulky: boolean;
  estimated_days_label: string;
  enabled: boolean;
  sort_order: number;
  updated_at?: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  category: ProductCategory;
  price_eur: number;
  compare_at_eur?: number | null;
  stock: number;
  stiffness_level: number;
  spec_label: string;
  featured: boolean;
  active: boolean;
  image_url: string;
  images?: string[];
  deck_variant: string;
  tags: string[];
  is_bulky?: boolean;
  bulky_surcharge_cents?: number;
  shipping_restricted?: boolean;
  created_at: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  provider: "email" | "google";
  role: "customer" | "admin";
}

export interface Customer {
  id: string;
  user_id?: string | null;
  email: string;
  full_name: string;
  phone: string;
  city: string;
  accepts_marketing: boolean;
  orders_count: number;
  total_spent_eur: number;
  last_order_at?: string | null;
  created_at: string;
}

export interface ShippingAddress {
  full_name?: string;
  phone?: string;
  country_code?: string;
  country_name?: string;
  province?: string;
  city?: string;
  address_line?: string;
  floor_door?: string;
  instructions?: string;
  postal_code?: string;
  pickup_store?: string;
  reference?: string;
}

export interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  product_category: ProductCategory | string;
  quantity: number;
  unit_price_eur: number;
  line_total_eur: number;
}

export type NotificationDeliveryMode =
  | "resend"
  | "telegram"
  | "not_configured"
  | "failed"
  | "demo_preview"
  | "demo_log";

export interface Order {
  id: string;
  order_number: string;
  user_id?: string | null;
  customer_id?: string | null;
  customer_email: string;
  customer_name: string;
  customer_phone: string;
  fulfillment_method: FulfillmentMethod;
  shipping_address: ShippingAddress;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  shipping_status: ShippingStatus;
  shipping_zone_code?: string;
  shipping_zone_name?: string;
  shipping_method_id?: string | null;
  shipping_method_name?: string;
  shipping_provider_code?: ShippingProviderCode;
  shipping_estimated_days?: string;
  subtotal_cents?: number;
  discount_cents?: number;
  shipping_base_cents?: number;
  shipping_bulky_surcharge_cents?: number;
  shipping_cost_cents?: number;
  total_cents?: number;
  subtotal_eur: number;
  shipping_eur: number;
  discount_eur: number;
  total_eur: number;
  carrier_name?: string;
  tracking_number?: string;
  tracking_url?: string;
  shipped_at?: string | null;
  delivered_at?: string | null;
  promo_code?: string | null;
  notes: string;
  email_sent: boolean;
  email_mode?: "resend" | "not_configured" | "failed" | "demo_preview";
  bot_notified: boolean;
  bot_mode?: "telegram" | "not_configured" | "failed" | "demo_log";
  items: OrderItem[];
  created_at: string;
  updated_at?: string;
}

export interface PromotionCampaign {
  id: string;
  subject: string;
  headline: string;
  message: string;
  promo_code: string;
  discount_text: string;
  recipients_count: number;
  recipients: string[];
  mode: "resend" | "demo_preview";
  created_at: string;
}

export interface BotNotificationLog {
  id: string;
  order_number: string;
  message: string;
  channel: "telegram" | "demo_bot";
  delivered: boolean;
  created_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  created_at: string;
}

export interface LookbookItem {
  id: string;
  badge: string;
  title: string;
  gear: string;
  image_url: string;
  href: string;
  sort_order: number;
}

export function eurToCents(eurAmount: number): number {
  if (!Number.isFinite(eurAmount)) return 0;
  return Math.round(Number(eurAmount) * 100);
}

export function centsToEur(centsAmount: number): number {
  if (!Number.isFinite(centsAmount)) return 0;
  return Number((Math.round(centsAmount) / 100).toFixed(2));
}

export function isUploadedProductImage(url?: string | null): url is string {
  if (!url) return false;
  return (
    url.startsWith("http://") ||
    url.startsWith("https://") ||
    url.startsWith("/uploads/") ||
    url.startsWith("data:image/")
  );
}

export function getProductGallery(product?: Partial<Product> | null): string[] {
  if (!product) return [];
  const fromArray = Array.isArray(product.images)
    ? product.images.filter(isUploadedProductImage)
    : [];
  if (fromArray.length > 0) return fromArray;
  if (isUploadedProductImage(product.image_url)) return [product.image_url];
  return [];
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatCents(cents: number): string {
  return formatEur(centsToEur(cents));
}

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  skateboards: "Skateboards",
  gorros: "Gorros Skater",
  completos: "Completos",
  accesorios: "Accesorios",
};

export const FULFILLMENT_LABELS: Record<FulfillmentMethod, string> = {
  pickup: "Recogida en tienda (Bilbao)",
  home_shipping: "Envío a domicilio",
  delivery: "Entrega local",
  national_shipping: "Envío nacional",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  stripe: "Tarjeta / Stripe",
  paypal: "PayPal",
  cash: "Efectivo en tienda (Bilbao)",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Pendiente de pago",
  paid: "Pagado",
  cash_on_delivery: "Pago en tienda / entrega",
  failed: "Pago fallido",
  refunded: "Reembolsado",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Nueva",
  preparing: "Preparando",
  ready: "Lista para entrega",
  shipped: "Enviada",
  completed: "Completada",
  cancelled: "Cancelada",
};

export const SHIPPING_STATUS_LABELS: Record<ShippingStatus, string> = {
  pending_preparation: "Pendiente de preparación",
  preparing: "Preparando",
  shipped: "Enviado",
  delivered: "Entregado",
  ready_for_pickup: "Listo para recoger",
  picked_up: "Recogido",
  cancelled: "Cancelado",
};

export const SHIPPING_PROVIDER_LABELS: Record<ShippingProviderCode, string> = {
  manual: "Tarifa Manual (Switch Skate Shop)",
  sendcloud: "Sendcloud API (Preparado)",
  correos_express: "Correos Express (Preparado)",
  seur: "SEUR (Preparado)",
  mrw: "MRW (Preparado)",
  gls: "GLS Spain (Preparado)",
};
