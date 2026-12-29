export type ProductCategory = "skateboards" | "gorros" | "completos" | "accesorios";

export type FulfillmentMethod = "delivery" | "pickup" | "national_shipping";

export type PaymentMethod = "stripe" | "paypal" | "cash";

export type PaymentStatus = "pending" | "paid" | "cash_on_delivery" | "failed" | "refunded";

export type OrderStatus = "new" | "preparing" | "ready" | "shipped" | "completed" | "cancelled";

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
  stiffness_level: number; // 1 to 5 dots shown on card like the reference
  spec_label: string; // e.g. "POP / RIGIDEZ" or "ABRIGO / FIT"
  featured: boolean;
  active: boolean;
  image_url: string;
  images?: string[];
  deck_variant: string;
  tags: string[];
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
  address_line?: string;
  city?: string;
  postal_code?: string;
  province?: string;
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
  subtotal_eur: number;
  shipping_eur: number;
  discount_eur: number;
  total_eur: number;
  promo_code?: string | null;
  notes: string;
  email_sent: boolean;
  email_mode?: "resend" | "demo_preview";
  bot_notified: boolean;
  bot_mode?: "telegram" | "demo_log";
  items: OrderItem[];
  created_at: string;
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

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  skateboards: "Skateboards",
  gorros: "Gorros Skater",
  completos: "Completos",
  accesorios: "Accesorios",
};

export const FULFILLMENT_LABELS: Record<FulfillmentMethod, string> = {
  delivery: "Delivery Local (Express)",
  pickup: "Pickup en Tienda",
  national_shipping: "Envío Nacional (24/48h)",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  stripe: "Tarjeta / Stripe",
  paypal: "PayPal",
  cash: "Efectivo al recibir / retirar",
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  new: "Nueva",
  preparing: "Preparando",
  ready: "Lista para entrega",
  shipped: "Enviada",
  completed: "Completada",
  cancelled: "Cancelada",
};
