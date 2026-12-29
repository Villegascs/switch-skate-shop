import fs from "fs";
import os from "os";
import path from "path";
import {
  Product,
  Customer,
  Order,
  PromotionCampaign,
  BotNotificationLog,
  ContactMessage,
  LookbookItem,
  ShippingZone,
  ShippingMethod,
  AuthUser,
  getProductGallery,
  eurToCents,
} from "./types";
import {
  INITIAL_PRODUCTS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_PROMOTIONS,
  INITIAL_BOT_LOGS,
  INITIAL_LOOKBOOK,
} from "./seed-data";
import {
  INITIAL_SHIPPING_METHODS,
  INITIAL_SHIPPING_ZONES,
} from "./shipping/defaults";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "./supabase/server";

async function getDbSupabase() {
  return createSupabaseAdminClient() ?? (await createSupabaseServerClient());
}

interface LocalDatabase {
  products: Product[];
  customers: Customer[];
  orders: Order[];
  promotions: PromotionCampaign[];
  botLogs: BotNotificationLog[];
  contacts: ContactMessage[];
  lookbook?: LookbookItem[];
  shippingZones?: ShippingZone[];
  shippingMethods?: ShippingMethod[];
  demoUsers: Array<AuthUser & { passwordHash?: string }>;
}

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "switch-skate-data")
  : path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.local.json");

let memoryFallbackDb: LocalDatabase | null = null;

function ensureLocalDb(): LocalDatabase {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      const initial: LocalDatabase = {
        products: INITIAL_PRODUCTS,
        customers: INITIAL_CUSTOMERS,
        orders: INITIAL_ORDERS,
        promotions: INITIAL_PROMOTIONS,
        botLogs: INITIAL_BOT_LOGS,
        contacts: [],
        lookbook: INITIAL_LOOKBOOK,
        shippingZones: INITIAL_SHIPPING_ZONES,
        shippingMethods: INITIAL_SHIPPING_METHODS,
        demoUsers: [
          {
            id: "admin-demo-1",
            email: "webswitchskateshop@gmail.com",
            full_name: "Admin Switch Skate",
            provider: "google",
            role: "admin",
          },
        ],
      };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), "utf-8");
      memoryFallbackDb = initial;
      return initial;
    }

    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as LocalDatabase;
    if (!parsed.shippingZones) parsed.shippingZones = [...INITIAL_SHIPPING_ZONES];
    if (!parsed.shippingMethods) parsed.shippingMethods = [...INITIAL_SHIPPING_METHODS];
    memoryFallbackDb = parsed;
    return parsed;
  } catch {
    if (!memoryFallbackDb) {
      memoryFallbackDb = {
        products: [...INITIAL_PRODUCTS],
        customers: [...INITIAL_CUSTOMERS],
        orders: [...INITIAL_ORDERS],
        promotions: [...INITIAL_PROMOTIONS],
        botLogs: [...INITIAL_BOT_LOGS],
        contacts: [],
        shippingZones: [...INITIAL_SHIPPING_ZONES],
        shippingMethods: [...INITIAL_SHIPPING_METHODS],
        demoUsers: [],
      };
    }
    return memoryFallbackDb;
  }
}

function saveLocalDb(db: LocalDatabase) {
  memoryFallbackDb = db;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Kept in memoryFallbackDb if filesystem is read-only
  }
}

// ==========================================
// PRODUCTOS E INVENTARIO
// ==========================================
export async function getProducts(includeInactive = false): Promise<Product[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    let query = supabase
      .from("products")
      .select("*")
      .order("featured", { ascending: false })
      .order("created_at", { ascending: true });

    if (!includeInactive) {
      query = query.eq("active", true);
    }

    const { data, error } = await query;
    if (!error && data) {
      return data.map((row) => {
        const gallery = getProductGallery(row as Partial<Product>);
        return {
          ...row,
          price_eur: Number(row.price_eur),
          compare_at_eur: row.compare_at_eur ? Number(row.compare_at_eur) : null,
          images: gallery,
          image_url: gallery[0] ?? row.image_url ?? "",
          is_bulky: Boolean(row.is_bulky ?? false),
          bulky_surcharge_cents: Number(row.bulky_surcharge_cents ?? 0),
          shipping_restricted: Boolean(row.shipping_restricted ?? false),
        };
      }) as Product[];
    }
  }

  const db = ensureLocalDb();
  return includeInactive ? db.products : db.products.filter((p) => p.active);
}

export async function getProductBySlugOrId(
  idOrSlug: string
): Promise<Product | null> {
  const products = await getProducts(true);
  return (
    products.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null
  );
}

export async function upsertProduct(
  input: Partial<Product> & {
    name: string;
    price_eur: number;
    category: Product["category"];
  }
): Promise<Product> {
  const slugBase =
    input.slug ||
    input.name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

  const cleanGallery = getProductGallery(input);
  const primaryImageUrl = cleanGallery[0] ?? "";

  const supabase = await getDbSupabase();
  if (supabase) {
    const isNew = !input.id;
    const payload = {
      ...(input.id ? { id: input.id } : {}),
      slug: isNew
        ? `${slugBase}-${Math.floor(Math.random() * 900 + 100)}`
        : slugBase,
      name: input.name,
      subtitle: input.subtitle ?? "SWITCH SKATE CO.",
      description: input.description ?? "",
      category: input.category,
      price_eur: Number(input.price_eur),
      compare_at_eur: input.compare_at_eur
        ? Number(input.compare_at_eur)
        : null,
      stock: Number(input.stock ?? 10),
      stiffness_level: Number(input.stiffness_level ?? 4),
      spec_label:
        input.spec_label ??
        (input.category === "gorros" ? "AJUSTE / GROSOR" : "POP / RIGIDEZ"),
      featured: Boolean(input.featured ?? false),
      active: input.active !== undefined ? Boolean(input.active) : true,
      image_url: primaryImageUrl,
      images: cleanGallery,
      deck_variant:
        input.deck_variant ??
        (input.category === "gorros" ? "beanie-mint" : "kind-chaos"),
      tags: input.tags ?? [],
      is_bulky: Boolean(input.is_bulky ?? false),
      bulky_surcharge_cents: Math.max(
        0,
        Math.round(Number(input.bulky_surcharge_cents ?? 0))
      ),
      shipping_restricted: Boolean(input.shipping_restricted ?? false),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("products")
      .upsert(payload)
      .select("*")
      .single();

    if (!error && data) {
      const savedGallery = getProductGallery(data as Partial<Product>);
      return {
        ...data,
        price_eur: Number(data.price_eur),
        compare_at_eur: data.compare_at_eur ? Number(data.compare_at_eur) : null,
        images: savedGallery,
        image_url: savedGallery[0] ?? "",
        is_bulky: Boolean(data.is_bulky ?? false),
        bulky_surcharge_cents: Number(data.bulky_surcharge_cents ?? 0),
        shipping_restricted: Boolean(data.shipping_restricted ?? false),
      } as Product;
    }
    console.error("Supabase upsertProduct error:", error);
  }

  const db = ensureLocalDb();
  const existingIdx = input.id
    ? db.products.findIndex((p) => p.id === input.id)
    : -1;

  if (existingIdx >= 0) {
    const updated: Product = {
      ...db.products[existingIdx],
      ...input,
      slug: slugBase,
      price_eur: Number(input.price_eur),
      stock: Number(input.stock ?? db.products[existingIdx].stock),
      stiffness_level: Number(
        input.stiffness_level ?? db.products[existingIdx].stiffness_level
      ),
      images: cleanGallery,
      image_url: primaryImageUrl,
      is_bulky: Boolean(input.is_bulky ?? db.products[existingIdx].is_bulky),
      bulky_surcharge_cents: Math.max(
        0,
        Math.round(
          Number(
            input.bulky_surcharge_cents ??
              db.products[existingIdx].bulky_surcharge_cents ??
              0
          )
        )
      ),
      shipping_restricted: Boolean(
        input.shipping_restricted ??
          db.products[existingIdx].shipping_restricted
      ),
    };
    db.products[existingIdx] = updated;
    saveLocalDb(db);
    return updated;
  }

  const created: Product = {
    id: `prod-${Date.now()}`,
    slug: `${slugBase}-${Math.floor(Math.random() * 900 + 100)}`,
    name: input.name,
    subtitle: input.subtitle || "SWITCH SKATE CO.",
    description: input.description || "Producto oficial Switch Skate Shop.",
    category: input.category,
    price_eur: Number(input.price_eur),
    compare_at_eur: input.compare_at_eur ? Number(input.compare_at_eur) : null,
    stock: Number(input.stock ?? 10),
    stiffness_level: Number(input.stiffness_level ?? 4),
    spec_label:
      input.spec_label ||
      (input.category === "gorros" ? "AJUSTE / GROSOR" : "POP / RIGIDEZ"),
    featured: Boolean(input.featured ?? false),
    active: input.active !== undefined ? Boolean(input.active) : true,
    image_url: primaryImageUrl,
    images: cleanGallery,
    deck_variant:
      input.deck_variant ||
      (input.category === "gorros" ? "beanie-mint" : "kind-chaos"),
    tags: input.tags || ["Nuevo Drop"],
    is_bulky: Boolean(input.is_bulky ?? false),
    bulky_surcharge_cents: Math.max(
      0,
      Math.round(Number(input.bulky_surcharge_cents ?? 0))
    ),
    shipping_restricted: Boolean(input.shipping_restricted ?? false),
    created_at: new Date().toISOString(),
  };

  db.products.unshift(created);
  saveLocalDb(db);
  return created;
}

export async function deleteProductById(id: string): Promise<boolean> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (!error) return true;
  }

  const db = ensureLocalDb();
  db.products = db.products.filter((p) => p.id !== id);
  saveLocalDb(db);
  return true;
}

// ==========================================
// ZONAS Y MÉTODOS DE ENVÍO (BILBAO / ESPAÑA)
// ==========================================
export async function getShippingZones(): Promise<ShippingZone[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("shipping_zones")
      .select("*")
      .order("sort_order", { ascending: true });

    if (!error && data && data.length > 0) {
      return data.map((z) => ({
        ...z,
        country_codes: Array.isArray(z.country_codes) ? z.country_codes : ["ES"],
        postal_prefixes: Array.isArray(z.postal_prefixes)
          ? z.postal_prefixes
          : [],
        enabled: Boolean(z.enabled),
        sort_order: Number(z.sort_order ?? 0),
      })) as ShippingZone[];
    }
  }

  const db = ensureLocalDb();
  return db.shippingZones && db.shippingZones.length > 0
    ? db.shippingZones
    : INITIAL_SHIPPING_ZONES;
}

export async function upsertShippingZone(
  input: Partial<ShippingZone> & { name: string; code: string }
): Promise<ShippingZone> {
  const id =
    input.id ||
    `zone-${input.code
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}`;

  const payload = {
    id,
    code: input.code.trim().toLowerCase(),
    name: input.name.trim(),
    country_codes: (input.country_codes ?? ["ES"]).map((c) =>
      c.trim().toUpperCase()
    ),
    postal_prefixes: (input.postal_prefixes ?? []).map((p) => p.trim()),
    enabled: Boolean(input.enabled ?? false),
    blocked_message:
      input.blocked_message?.trim() ??
      `Actualmente no realizamos envíos a ${input.name.trim()}.`,
    sort_order: Number(input.sort_order ?? 10),
    updated_at: new Date().toISOString(),
  };

  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("shipping_zones")
      .upsert(payload)
      .select("*")
      .single();

    if (!error && data) {
      return data as ShippingZone;
    }
    console.error("Supabase upsertShippingZone error:", error);
  }

  const db = ensureLocalDb();
  const list = [...(db.shippingZones ?? INITIAL_SHIPPING_ZONES)];
  const idx = list.findIndex((z) => z.id === id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...payload };
  } else {
    list.push(payload);
  }
  db.shippingZones = list;
  saveLocalDb(db);
  return payload;
}

export async function deleteShippingZone(id: string): Promise<boolean> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("shipping_zones")
      .delete()
      .eq("id", id);
    if (!error) return true;
  }

  const db = ensureLocalDb();
  db.shippingZones = (db.shippingZones ?? INITIAL_SHIPPING_ZONES).filter(
    (z) => z.id !== id
  );
  db.shippingMethods = (db.shippingMethods ?? INITIAL_SHIPPING_METHODS).filter(
    (m) => m.zone_id !== id
  );
  saveLocalDb(db);
  return true;
}

export async function getShippingMethods(): Promise<ShippingMethod[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("shipping_methods")
      .select("*")
      .order("sort_order", { ascending: true });

    if (!error && data && data.length > 0) {
      return data.map((m) => ({
        ...m,
        zone_id: m.zone_id ?? null,
        price_cents: Number(m.price_cents ?? 0),
        free_shipping_threshold_cents:
          m.free_shipping_threshold_cents === null ||
          m.free_shipping_threshold_cents === undefined
            ? null
            : Number(m.free_shipping_threshold_cents),
        bulky_surcharge_cents: Number(m.bulky_surcharge_cents ?? 0),
        allow_bulky: Boolean(m.allow_bulky ?? true),
        enabled: Boolean(m.enabled),
        sort_order: Number(m.sort_order ?? 0),
      })) as ShippingMethod[];
    }
  }

  const db = ensureLocalDb();
  return db.shippingMethods && db.shippingMethods.length > 0
    ? db.shippingMethods
    : INITIAL_SHIPPING_METHODS;
}

export async function upsertShippingMethod(
  input: Partial<ShippingMethod> & {
    name: string;
    code: string;
    type: ShippingMethod["type"];
  }
): Promise<ShippingMethod> {
  const id =
    input.id ||
    `method-${input.code
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")}-${Date.now().toString().slice(-4)}`;

  const payload = {
    id,
    zone_id: input.type === "pickup" ? null : input.zone_id || null,
    code: input.code.trim().toLowerCase(),
    type: input.type,
    provider_code: input.provider_code ?? "manual",
    name: input.name.trim(),
    description: input.description?.trim() ?? "",
    store_address:
      input.type === "pickup"
        ? input.store_address?.trim() ||
          "Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao, Bizkaia"
        : "",
    price_cents: Math.max(0, Math.round(Number(input.price_cents ?? 0))),
    free_shipping_threshold_cents:
      input.free_shipping_threshold_cents === null ||
      input.free_shipping_threshold_cents === undefined ||
      Number.isNaN(Number(input.free_shipping_threshold_cents))
        ? null
        : Math.max(
            0,
            Math.round(Number(input.free_shipping_threshold_cents))
          ),
    bulky_surcharge_cents: Math.max(
      0,
      Math.round(Number(input.bulky_surcharge_cents ?? 0))
    ),
    allow_bulky: input.allow_bulky !== undefined ? Boolean(input.allow_bulky) : true,
    estimated_days_label:
      input.estimated_days_label?.trim() || "2-5 días laborables",
    enabled: input.enabled !== undefined ? Boolean(input.enabled) : true,
    sort_order: Number(input.sort_order ?? 10),
    updated_at: new Date().toISOString(),
  };

  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("shipping_methods")
      .upsert(payload)
      .select("*")
      .single();

    if (!error && data) {
      return {
        ...data,
        price_cents: Number(data.price_cents),
        free_shipping_threshold_cents:
          data.free_shipping_threshold_cents === null
            ? null
            : Number(data.free_shipping_threshold_cents),
        bulky_surcharge_cents: Number(data.bulky_surcharge_cents ?? 0),
      } as ShippingMethod;
    }
    console.error("Supabase upsertShippingMethod error:", error);
  }

  const db = ensureLocalDb();
  const list = [...(db.shippingMethods ?? INITIAL_SHIPPING_METHODS)];
  const idx = list.findIndex((m) => m.id === id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...payload };
  } else {
    list.push(payload);
  }
  db.shippingMethods = list;
  saveLocalDb(db);
  return payload;
}

export async function deleteShippingMethod(id: string): Promise<boolean> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("shipping_methods")
      .delete()
      .eq("id", id);
    if (!error) return true;
  }

  const db = ensureLocalDb();
  db.shippingMethods = (db.shippingMethods ?? INITIAL_SHIPPING_METHODS).filter(
    (m) => m.id !== id
  );
  saveLocalDb(db);
  return true;
}

// ==========================================
// CLIENTES Y PROMOCIONES
// ==========================================
export async function getCustomers(): Promise<Customer[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      return data.map((c) => ({
        ...c,
        total_spent_eur: Number(c.total_spent_eur),
      })) as Customer[];
    }
  }

  const db = ensureLocalDb();
  return db.customers;
}

export async function upsertCustomerRecord(input: {
  user_id?: string | null;
  email: string;
  full_name: string;
  phone?: string;
  city?: string;
  accepts_marketing?: boolean;
  orderAmountEur?: number;
}): Promise<Customer> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const supabase = await getDbSupabase();

  if (supabase) {
    const { data: existing } = await supabase
      .from("customers")
      .select("*")
      .eq("email", normalizedEmail)
      .maybeSingle();

    const ordersCount =
      (existing?.orders_count ?? 0) + (input.orderAmountEur ? 1 : 0);
    const totalSpent =
      Number(existing?.total_spent_eur ?? 0) +
      Number(input.orderAmountEur ?? 0);

    const { data, error } = await supabase
      .from("customers")
      .upsert(
        {
          email: normalizedEmail,
          user_id: input.user_id ?? existing?.user_id ?? null,
          full_name:
            input.full_name ||
            existing?.full_name ||
            normalizedEmail.split("@")[0],
          phone: input.phone ?? existing?.phone ?? "",
          city: input.city ?? existing?.city ?? "",
          accepts_marketing:
            input.accepts_marketing ?? existing?.accepts_marketing ?? true,
          orders_count: ordersCount,
          total_spent_eur: totalSpent,
          last_order_at: input.orderAmountEur
            ? new Date().toISOString()
            : existing?.last_order_at ?? null,
        },
        { onConflict: "email" }
      )
      .select("*")
      .single();

    if (!error && data) {
      return {
        ...data,
        total_spent_eur: Number(data.total_spent_eur),
      } as Customer;
    }
  }

  const db = ensureLocalDb();
  const idx = db.customers.findIndex(
    (c) => c.email.toLowerCase() === normalizedEmail
  );
  if (idx >= 0) {
    const curr = db.customers[idx];
    const updated: Customer = {
      ...curr,
      user_id: input.user_id ?? curr.user_id,
      full_name: input.full_name || curr.full_name,
      phone: input.phone || curr.phone,
      city: input.city || curr.city,
      accepts_marketing:
        input.accepts_marketing !== undefined
          ? input.accepts_marketing
          : curr.accepts_marketing,
      orders_count: curr.orders_count + (input.orderAmountEur ? 1 : 0),
      total_spent_eur: Number(
        (curr.total_spent_eur + (input.orderAmountEur ?? 0)).toFixed(2)
      ),
      last_order_at: input.orderAmountEur
        ? new Date().toISOString()
        : curr.last_order_at,
    };
    db.customers[idx] = updated;
    saveLocalDb(db);
    return updated;
  }

  const created: Customer = {
    id: `cust-${Date.now()}`,
    user_id: input.user_id ?? null,
    email: normalizedEmail,
    full_name: input.full_name || normalizedEmail.split("@")[0],
    phone: input.phone || "",
    city: input.city || "",
    accepts_marketing: input.accepts_marketing ?? true,
    orders_count: input.orderAmountEur ? 1 : 0,
    total_spent_eur: Number((input.orderAmountEur ?? 0).toFixed(2)),
    last_order_at: input.orderAmountEur ? new Date().toISOString() : null,
    created_at: new Date().toISOString(),
  };

  db.customers.unshift(created);
  saveLocalDb(db);
  return created;
}

// ==========================================
// ÓRDENES (CON SNAPSHOT INMUTABLE Y SEGUIMIENTO)
// ==========================================
function normalizeDbOrder(o: Record<string, unknown>): Order {
  const subtotalEur = Number(o.subtotal_eur ?? 0);
  const shippingEur = Number(o.shipping_eur ?? 0);
  const discountEur = Number(o.discount_eur ?? 0);
  const totalEur = Number(o.total_eur ?? 0);
  const rawItems = Array.isArray(o.items) ? o.items : [];

  return {
    ...(o as unknown as Order),
    shipping_status:
      (o.shipping_status as Order["shipping_status"]) || "pending_preparation",
    subtotal_eur: subtotalEur,
    shipping_eur: shippingEur,
    discount_eur: discountEur,
    total_eur: totalEur,
    subtotal_cents:
      typeof o.subtotal_cents === "number"
        ? o.subtotal_cents
        : eurToCents(subtotalEur),
    discount_cents:
      typeof o.discount_cents === "number"
        ? o.discount_cents
        : eurToCents(discountEur),
    shipping_cost_cents:
      typeof o.shipping_cost_cents === "number"
        ? o.shipping_cost_cents
        : eurToCents(shippingEur),
    total_cents:
      typeof o.total_cents === "number"
        ? o.total_cents
        : eurToCents(totalEur),
    carrier_name: String(o.carrier_name ?? ""),
    tracking_number: String(o.tracking_number ?? ""),
    tracking_url: String(o.tracking_url ?? ""),
    items: rawItems.map((it: Record<string, unknown>) => ({
      ...it,
      unit_price_eur: Number(it.unit_price_eur),
      line_total_eur: Number(it.line_total_eur),
    })) as Order["items"],
  };
}

export async function getOrders(): Promise<Order[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .order("created_at", { ascending: false });

    if (!error && data) {
      return data.map((o) => normalizeDbOrder(o as Record<string, unknown>));
    }
  }

  const db = ensureLocalDb();
  return db.orders;
}

export async function getOrderById(orderId: string): Promise<Order | null> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*, items:order_items(*)")
      .eq("id", orderId)
      .maybeSingle();

    if (!error && data) {
      return normalizeDbOrder(data as Record<string, unknown>);
    }
  }

  const db = ensureLocalDb();
  return db.orders.find((o) => o.id === orderId) ?? null;
}

export async function createOrderRecord(
  orderInput: Omit<Order, "id" | "order_number" | "created_at">
): Promise<Order> {
  const orderNumber = `SW-${Math.floor(100000 + Math.random() * 900000)}`;

  const customer = await upsertCustomerRecord({
    user_id: orderInput.user_id,
    email: orderInput.customer_email,
    full_name: orderInput.customer_name,
    phone: orderInput.customer_phone,
    city:
      orderInput.shipping_address?.city ||
      (orderInput.fulfillment_method === "pickup" ? "Bilbao" : ""),
    orderAmountEur: orderInput.total_eur,
  });

  const supabase = await getDbSupabase();
  if (supabase && orderInput.user_id) {
    const { data: createdOrder, error } = await supabase
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: orderInput.user_id,
        customer_id: customer.id.startsWith("cust-") ? null : customer.id,
        customer_email: orderInput.customer_email,
        customer_name: orderInput.customer_name,
        customer_phone: orderInput.customer_phone,
        fulfillment_method: orderInput.fulfillment_method,
        shipping_address: orderInput.shipping_address,
        payment_method: orderInput.payment_method,
        payment_status: orderInput.payment_status,
        order_status: orderInput.order_status,
        shipping_status: orderInput.shipping_status ?? "pending_preparation",
        shipping_zone_code: orderInput.shipping_zone_code ?? "",
        shipping_zone_name: orderInput.shipping_zone_name ?? "",
        shipping_method_id: orderInput.shipping_method_id ?? null,
        shipping_method_name: orderInput.shipping_method_name ?? "",
        shipping_provider_code: orderInput.shipping_provider_code ?? "manual",
        shipping_estimated_days: orderInput.shipping_estimated_days ?? "",
        subtotal_cents:
          orderInput.subtotal_cents ?? eurToCents(orderInput.subtotal_eur),
        discount_cents:
          orderInput.discount_cents ?? eurToCents(orderInput.discount_eur),
        shipping_base_cents:
          orderInput.shipping_base_cents ?? eurToCents(orderInput.shipping_eur),
        shipping_bulky_surcharge_cents:
          orderInput.shipping_bulky_surcharge_cents ?? 0,
        shipping_cost_cents:
          orderInput.shipping_cost_cents ?? eurToCents(orderInput.shipping_eur),
        total_cents: orderInput.total_cents ?? eurToCents(orderInput.total_eur),
        subtotal_eur: orderInput.subtotal_eur,
        shipping_eur: orderInput.shipping_eur,
        discount_eur: orderInput.discount_eur,
        total_eur: orderInput.total_eur,
        carrier_name: orderInput.carrier_name ?? "",
        tracking_number: orderInput.tracking_number ?? "",
        tracking_url: orderInput.tracking_url ?? "",
        promo_code: orderInput.promo_code ?? null,
        notes: orderInput.notes,
        email_sent: orderInput.email_sent,
        bot_notified: orderInput.bot_notified,
      })
      .select("*")
      .single();

    if (!error && createdOrder) {
      const itemsToInsert = orderInput.items.map((item) => ({
        order_id: createdOrder.id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_category: item.product_category,
        quantity: item.quantity,
        unit_price_eur: item.unit_price_eur,
        line_total_eur: item.line_total_eur,
      }));
      // trg_decrement_product_stock decrements products.stock automatically on insert
      await supabase.from("order_items").insert(itemsToInsert);

      return normalizeDbOrder({
        ...(createdOrder as Record<string, unknown>),
        items: orderInput.items,
      });
    }
    console.error("Supabase createOrderRecord error:", error);
  }

  const freshDb = ensureLocalDb();
  const newOrder: Order = {
    ...orderInput,
    id: `ord-${Date.now()}`,
    order_number: orderNumber,
    customer_id: customer.id,
    created_at: new Date().toISOString(),
  };

  for (const item of orderInput.items) {
    const pIdx = freshDb.products.findIndex((p) => p.id === item.product_id);
    if (pIdx >= 0) {
      freshDb.products[pIdx].stock = Math.max(
        0,
        freshDb.products[pIdx].stock - item.quantity
      );
    }
  }

  freshDb.orders.unshift(newOrder);
  saveLocalDb(freshDb);
  return newOrder;
}

export async function updateOrderStatus(
  orderId: string,
  updates: Partial<
    Pick<
      Order,
      | "order_status"
      | "payment_status"
      | "shipping_status"
      | "carrier_name"
      | "tracking_number"
      | "tracking_url"
      | "shipped_at"
      | "delivered_at"
      | "email_sent"
      | "bot_notified"
    >
  >
): Promise<Order | null> {
  const payload = {
    ...updates,
    updated_at: new Date().toISOString(),
  };

  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .update(payload)
      .eq("id", orderId)
      .select("*, items:order_items(*)")
      .single();

    if (!error && data) {
      return normalizeDbOrder(data as Record<string, unknown>);
    }
  }

  const db = ensureLocalDb();
  const idx = db.orders.findIndex((o) => o.id === orderId);
  if (idx < 0) return null;

  db.orders[idx] = { ...db.orders[idx], ...payload };
  saveLocalDb(db);
  return db.orders[idx];
}

// ==========================================
// HISTORIAL DE PROMOCIONES, BOT & CONTACTO
// ==========================================
export async function getPromotionsLog(): Promise<PromotionCampaign[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("promotions_log")
      .select("*")
      .order("created_at", { ascending: false });
    if (!error && data) {
      return data as PromotionCampaign[];
    }
  }
  const db = ensureLocalDb();
  return db.promotions;
}

export async function recordPromotionCampaign(
  campaign: Omit<PromotionCampaign, "id" | "created_at">
): Promise<PromotionCampaign> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("promotions_log")
      .insert({
        subject: campaign.subject,
        headline: campaign.headline,
        message: campaign.message,
        promo_code: campaign.promo_code,
        discount_text: campaign.discount_text,
        recipients_count: campaign.recipients_count,
        recipients: campaign.recipients,
        mode: campaign.mode,
      })
      .select("*")
      .single();
    if (!error && data) {
      return data as PromotionCampaign;
    }
  }

  const db = ensureLocalDb();
  const created: PromotionCampaign = {
    ...campaign,
    id: `promo-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  db.promotions.unshift(created);
  saveLocalDb(db);
  return created;
}

export async function getBotLogs(): Promise<BotNotificationLog[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("bot_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    if (!error && data) {
      return data as BotNotificationLog[];
    }
  }
  const db = ensureLocalDb();
  return db.botLogs;
}

export async function addBotLog(
  entry: Omit<BotNotificationLog, "id" | "created_at">
): Promise<BotNotificationLog> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("bot_logs")
      .insert(entry)
      .select("*")
      .single();
    if (!error && data) {
      return data as BotNotificationLog;
    }
  }

  const db = ensureLocalDb();
  const created: BotNotificationLog = {
    ...entry,
    id: `bot-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  db.botLogs.unshift(created);
  saveLocalDb(db);
  return created;
}

export async function saveContactMessage(
  msg: Omit<ContactMessage, "id" | "created_at">
): Promise<ContactMessage> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("contact_messages")
      .insert(msg)
      .select("*")
      .single();
    if (!error && data) {
      return data as ContactMessage;
    }
  }
  const db = ensureLocalDb();
  const created: ContactMessage = {
    ...msg,
    id: `msg-${Date.now()}`,
    created_at: new Date().toISOString(),
  };
  db.contacts.unshift(created);
  saveLocalDb(db);
  return created;
}

// ==========================================
// LOOKBOOK EDITORIAL
// ==========================================
export async function getLookbookItems(): Promise<LookbookItem[]> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("lookbook_items")
      .select("*")
      .order("sort_order", { ascending: true });

    if (!error && data && data.length > 0) {
      return data as LookbookItem[];
    }
  }

  const db = ensureLocalDb();
  return db.lookbook && db.lookbook.length > 0 ? db.lookbook : INITIAL_LOOKBOOK;
}

export async function upsertLookbookItem(
  input: Partial<LookbookItem> & {
    badge: string;
    title: string;
    image_url: string;
  }
): Promise<LookbookItem> {
  const supabase = await getDbSupabase();
  const payload = {
    ...(input.id ? { id: input.id } : {}),
    badge: input.badge.trim(),
    title: input.title.trim(),
    gear: input.gear?.trim() ?? "",
    image_url: input.image_url,
    href: input.href || "/productos",
    sort_order: Number(input.sort_order ?? 1),
    updated_at: new Date().toISOString(),
  };

  if (supabase) {
    const { data, error } = await supabase
      .from("lookbook_items")
      .upsert(payload)
      .select("*")
      .single();

    if (!error && data) {
      return data as LookbookItem;
    }
    console.error("Supabase upsertLookbookItem error:", error);
  }

  const db = ensureLocalDb();
  const list =
    db.lookbook && db.lookbook.length > 0
      ? [...db.lookbook]
      : [...INITIAL_LOOKBOOK];
  const idx = input.id ? list.findIndex((i) => i.id === input.id) : -1;

  if (idx >= 0) {
    list[idx] = { ...list[idx], ...payload } as LookbookItem;
    db.lookbook = list;
    saveLocalDb(db);
    return list[idx];
  }

  const created: LookbookItem = {
    id: `lb-${Date.now()}`,
    badge: payload.badge,
    title: payload.title,
    gear: payload.gear,
    image_url: payload.image_url,
    href: payload.href,
    sort_order: payload.sort_order,
  };
  list.push(created);
  db.lookbook = list;
  saveLocalDb(db);
  return created;
}

export async function deleteLookbookItem(id: string): Promise<boolean> {
  const supabase = await getDbSupabase();
  if (supabase) {
    const { error } = await supabase
      .from("lookbook_items")
      .delete()
      .eq("id", id);
    if (!error) return true;
  }

  const db = ensureLocalDb();
  const list =
    db.lookbook && db.lookbook.length > 0 ? db.lookbook : INITIAL_LOOKBOOK;
  db.lookbook = list.filter((item) => item.id !== id);
  saveLocalDb(db);
  return true;
}

// ==========================================
// DEMO AUTH USERS (FALLBACK LOCAL)
// ==========================================
export function authenticateOrRegisterDemoUser(params: {
  mode: "login" | "signup" | "google";
  email: string;
  password?: string;
  fullName?: string;
}): { user?: AuthUser; error?: string } {
  const db = ensureLocalDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  const isAdmin = normalizedEmail === "webswitchskateshop@gmail.com";
  const existing = db.demoUsers.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );

  if (params.mode === "google") {
    if (existing) {
      const user: AuthUser = {
        id: existing.id,
        email: existing.email,
        full_name: existing.full_name,
        provider: "google",
        role: isAdmin ? "admin" : existing.role,
      };
      return { user };
    }
    const created: AuthUser = {
      id: `usr-google-${Date.now()}`,
      email: normalizedEmail,
      full_name: params.fullName || "Rider Google",
      provider: "google",
      role: isAdmin ? "admin" : "customer",
    };
    db.demoUsers.push(created);
    saveLocalDb(db);
    void upsertCustomerRecord({
      user_id: created.id,
      email: created.email,
      full_name: created.full_name,
    });
    return { user: created };
  }

  if (params.mode === "login") {
    if (!existing) {
      return {
        error: "No encontramos una cuenta con ese correo. ¡Créala en segundos!",
      };
    }
    if (
      existing.passwordHash &&
      params.password &&
      existing.passwordHash !== params.password
    ) {
      return { error: "Contraseña incorrecta." };
    }
    return {
      user: {
        id: existing.id,
        email: existing.email,
        full_name: existing.full_name,
        provider: existing.provider,
        role: isAdmin ? "admin" : existing.role,
      },
    };
  }

  if (existing) {
    return {
      error: "Ya existe una cuenta registrada con este correo. Inicia sesión.",
    };
  }

  const createdUser = {
    id: `usr-${Date.now()}`,
    email: normalizedEmail,
    full_name: params.fullName || normalizedEmail.split("@")[0],
    provider: "email" as const,
    role: (isAdmin ? "admin" : "customer") as "admin" | "customer",
    passwordHash: params.password || "",
  };
  db.demoUsers.push(createdUser);
  saveLocalDb(db);

  void upsertCustomerRecord({
    user_id: createdUser.id,
    email: createdUser.email,
    full_name: createdUser.full_name,
  });

  const { passwordHash: _unused, ...cleanUser } = createdUser;
  return { user: cleanUser };
}
