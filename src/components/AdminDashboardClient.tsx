"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bot,
  Boxes,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  LogOut,
  Mail,
  Megaphone,
  PackageCheck,
  Plus,
  Send,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  BotNotificationLog,
  CATEGORY_LABELS,
  Customer,
  FULFILLMENT_LABELS,
  LookbookItem,
  ORDER_STATUS_LABELS,
  Order,
  OrderStatus,
  PAYMENT_LABELS,
  Product,
  ProductCategory,
  PromotionCampaign,
  formatEur,
  getProductGallery,
} from "@/lib/types";
import { SkateProductVisual } from "./SkateProductVisual";
import { useShop } from "@/context/ShopContext";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type AdminTab = "orders" | "inventory" | "lookbook" | "customers";

const VARIANT_OPTIONS = [
  { value: "kind-chaos", label: "Tabla Dual: Kind Chaos (Azul/Menta)" },
  { value: "atelier", label: "Tabla Dual: Atelier (Eléctrico/Coral)" },
  { value: "this-is-base", label: "Tabla Dual: This Is Base (Menta/Carbón)" },
  { value: "happy", label: "Tabla Dual: Happy Riot (Naranja Flúor)" },
  { value: "complete-pro", label: "Skate Completo: Switch Team" },
  { value: "cruiser-mint", label: "Cruiser Completo: City Surf" },
  { value: "beanie-mint", label: "Gorro Skater: Fisherman Mint" },
  { value: "beanie-navy", label: "Gorro Skater: Dock Navy" },
  { value: "beanie-black", label: "Gorro Skater: Asphalt Black" },
  { value: "beanie-rust", label: "Gorro Skater: Terracota" },
  { value: "wheels-mint", label: "Hardware: Set 4 Ruedas 53mm" },
  { value: "trucks-raw", label: "Hardware: Ejes Hollow Raw" },
];

export function AdminDashboardClient({
  initialProducts,
  initialOrders,
  initialCustomers,
  initialPromotions,
  initialBotLogs,
  initialLookbook,
}: {
  initialProducts: Product[];
  initialOrders: Order[];
  initialCustomers: Customer[];
  initialPromotions: PromotionCampaign[];
  initialBotLogs: BotNotificationLog[];
  initialLookbook: LookbookItem[];
}) {
  const router = useRouter();
  const { logout } = useShop();
  const [tab, setTab] = useState<AdminTab>("orders");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [promotions, setPromotions] =
    useState<PromotionCampaign[]>(initialPromotions);
  const [botLogs, setBotLogs] = useState<BotNotificationLog[]>(initialBotLogs);
  const [lookbook, setLookbook] = useState<LookbookItem[]>(initialLookbook);
  const [uploadingLookId, setUploadingLookId] = useState<string | null>(null);

  // Product Modal State
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(
    null
  );
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Customer & Promotion Campaign State
  const [selectedEmails, setSelectedEmails] = useState<string[]>(
    initialCustomers.filter((c) => c.accepts_marketing).map((c) => c.email)
  );
  const [promoSubject, setPromoSubject] = useState(
    "🛹 Drop Exclusivo Switch Skate: 15% OFF en Tablas & Gorros"
  );
  const [promoHeadline, setPromoHeadline] = useState(
    "NUEVA COLECCIÓN STREET & BEANIES"
  );
  const [promoCode, setPromoCode] = useState("SWITCH15");
  const [promoDiscountText, setPromoDiscountText] = useState(
    "15% de descuento directo en toda la web"
  );
  const [promoMessage, setPromoMessage] = useState(
    "Acabamos de recibir nuevas tablas de 7 láminas Resin-7 y gorros Fisherman edición limitada. Usa tu código antes de que se agote el stock."
  );
  const [sendingPromo, setSendingPromo] = useState(false);
  const [promoPreviewHtml, setPromoPreviewHtml] = useState("");
  const [newCustEmail, setNewCustEmail] = useState("");
  const [newCustName, setNewCustName] = useState("");
  const [testingBot, setTestingBot] = useState(false);
  const [toast, setToast] = useState("");
  const [isAutoSyncing, setIsAutoSyncing] = useState(false);
  const prevOrdersCountRef = useRef(initialOrders.length);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  }, []);

  const syncLiveStore = useCallback(
    async (announceNewOrder = false) => {
      setIsAutoSyncing(true);
      try {
        const [prodRes, ordRes, promoRes, lbRes] = await Promise.all([
          fetch("/api/products?all=1", { cache: "no-store" }),
          fetch("/api/orders?scope=admin", { cache: "no-store" }),
          fetch("/api/admin/promotions", { cache: "no-store" }),
          fetch("/api/lookbook", { cache: "no-store" }),
        ]);
        if (prodRes.ok) {
          const d = await prodRes.json();
          setProducts(d.products);
        }
        if (ordRes.ok) {
          const d = await ordRes.json();
          const nextOrders = (d.orders || []) as Order[];
          if (
            announceNewOrder &&
            nextOrders.length > prevOrdersCountRef.current
          ) {
            notify(
              `🛹 ¡Nueva orden #${nextOrders[0]?.order_number || ""} recibida en vivo!`
            );
          }
          prevOrdersCountRef.current = nextOrders.length;
          setOrders(nextOrders);
          setBotLogs(d.botLogs || []);
        }
        if (promoRes.ok) {
          const d = await promoRes.json();
          setCustomers(d.customers);
          setPromotions(d.promotions);
        }
        if (lbRes.ok) {
          const d = await lbRes.json();
          if (d.lookbook) setLookbook(d.lookbook);
        }
      } catch {
        // ignore transient network blip
      } finally {
        setIsAutoSyncing(false);
      }
    },
    [notify]
  );

  // Automatic real-time synchronization (Supabase Realtime WebSockets + focus + heartbeat)
  useEffect(() => {
    const scheduleDebouncedSync = (isOrderEvent = false) => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        void syncLiveStore(isOrderEvent);
      }, 250);
    };

    const supabase = createSupabaseBrowserClient();
    const channel = supabase
      ? supabase
          .channel("admin-realtime-backoffice")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "orders" },
            (payload) => scheduleDebouncedSync(payload.eventType === "INSERT")
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "order_items" },
            () => scheduleDebouncedSync(false)
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "products" },
            () => scheduleDebouncedSync(false)
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "customers" },
            () => scheduleDebouncedSync(false)
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "promotions_log" },
            () => scheduleDebouncedSync(false)
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "bot_logs" },
            () => scheduleDebouncedSync(false)
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "lookbook_items" },
            () => scheduleDebouncedSync(false)
          )
          .subscribe()
      : null;

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void syncLiveStore(true);
      }
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncLiveStore(true);
      }
    }, 12000);

    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
      clearInterval(intervalId);
    };
  }, [syncLiveStore]);

  // KPIs
  const totalRevenueEur = orders
    .filter((o) => o.order_status !== "cancelled")
    .reduce((acc, o) => acc + o.total_eur, 0);
  const newOrdersCount = orders.filter((o) => o.order_status === "new").length;
  const lowStockCount = products.filter((p) => p.stock <= 8).length;

  // ============================================
  // HANDLERS: ORDERS & BOT
  // ============================================
  async function handleOrderStatusChange(orderId: string, status: OrderStatus) {
    const res = await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, order_status: status }),
    });
    if (res.ok) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, order_status: status } : o))
      );
      notify(`Estado actualizado a: ${ORDER_STATUS_LABELS[status]}`);
    }
  }

  async function handleTestTelegramBot() {
    setTestingBot(true);
    try {
      const res = await fetch("/api/admin/bot-test", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        if (data.log) {
          setBotLogs((prev) => [data.log, ...prev]);
        }
        notify("Aviso de prueba enviado al Bot de Telegram");
      }
    } finally {
      setTestingBot(false);
    }
  }

  // ============================================
  // HANDLERS: PRODUCTS & INVENTORY
  // ============================================
  async function handleQuickStockChange(product: Product, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    const res = await fetch("/api/products", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...product, stock: nextStock }),
    });
    if (res.ok) {
      const data = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? data.product : p))
      );
      notify(`Stock de ${product.name}: ${nextStock} uds`);
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct?.name || editingProduct.price_eur === undefined) return;
    setSavingProduct(true);
    try {
      const isEdit = Boolean(editingProduct.id);
      const res = await fetch("/api/products", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingProduct),
      });
      if (res.ok) {
        const data = await res.json();
        if (isEdit) {
          setProducts((prev) =>
            prev.map((p) => (p.id === data.product.id ? data.product : p))
          );
          notify("Producto actualizado correctamente");
        } else {
          setProducts((prev) => [data.product, ...prev]);
          notify("Nuevo producto añadido al catálogo");
        }
        setEditingProduct(null);
      }
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleDeleteProduct(id: string) {
    const res = await fetch(`/api/products?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      notify("Producto eliminado");
    }
  }

  // ============================================
  // HANDLERS: CUSTOMERS & PROMOTIONS
  // ============================================
  function toggleCustomerEmail(email: string) {
    setSelectedEmails((prev) =>
      prev.includes(email)
        ? prev.filter((e) => e !== email)
        : [...prev, email]
    );
  }

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!newCustEmail.trim()) return;
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_customer",
        email: newCustEmail.trim(),
        full_name: newCustName.trim() || newCustEmail.split("@")[0],
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCustomers((prev) => {
        const exists = prev.some((c) => c.id === data.customer.id);
        return exists
          ? prev.map((c) => (c.id === data.customer.id ? data.customer : c))
          : [data.customer, ...prev];
      });
      setSelectedEmails((prev) =>
        prev.includes(data.customer.email)
          ? prev
          : [...prev, data.customer.email]
      );
      setNewCustEmail("");
      setNewCustName("");
      notify("Cliente añadido a la lista de promociones");
    }
  }

  async function handleSendPromotion(e: React.FormEvent) {
    e.preventDefault();
    if (selectedEmails.length === 0) {
      notify("Selecciona al menos un cliente destinatario");
      return;
    }
    setSendingPromo(true);
    try {
      const res = await fetch("/api/admin/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: promoSubject,
          headline: promoHeadline,
          message: promoMessage,
          promoCode,
          discountText: promoDiscountText,
          recipientEmails: selectedEmails,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setPromotions((prev) => [data.campaign, ...prev]);
        setPromoPreviewHtml(data.previewHtml || "");
        notify(
          `Promoción enviada a ${selectedEmails.length} clientes vía Resend`
        );
      }
    } finally {
      setSendingPromo(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Toast Notification */}
      {toast ? (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#181F26] text-brand-mint text-xs font-display font-bold uppercase tracking-wider shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      ) : null}

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-brand-blue/10 text-brand-blue font-display font-bold text-[10px] uppercase tracking-widest">
            SWITCH SKATE SHOP · BACKOFFICE
          </span>
          <h1 className="font-display font-black text-2xl sm:text-3xl uppercase text-[#181F26] mt-1.5">
            Panel de Administración
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>{isAutoSyncing ? "Sincronizando..." : "En vivo"}</span>
          </div>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-slate-300 text-xs font-bold uppercase tracking-wider text-slate-700 shadow-sm"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Ver tienda
          </Link>

          <button
            type="button"
            onClick={async () => {
              await logout();
              router.refresh();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#181F26] hover:bg-slate-800 text-xs font-bold uppercase tracking-wider text-white shadow-sm"
          >
            <LogOut className="w-3.5 h-3.5 text-brand-mint" />
            Salir
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">
              Ventas Totales
            </span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-black text-2xl text-[#181F26]">
            {formatEur(totalRevenueEur)}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {orders.length} órdenes registradas
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">
              Órdenes Nuevas
            </span>
            <ShoppingBag className="w-4 h-4 text-brand-blue" />
          </div>
          <div className="font-display font-black text-2xl text-[#181F26]">
            {newOrdersCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Con aviso instantáneo por Bot
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">
              Inventario Activo
            </span>
            <Boxes className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="font-display font-black text-2xl text-[#181F26]">
            {products.length}
          </div>
          <p className="text-xs text-amber-700 font-medium mt-1">
            {lowStockCount} productos con stock ≤ 8 uds
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">
              Clientes &amp; Promos
            </span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-black text-2xl text-[#181F26]">
            {customers.length}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {promotions.length} campañas enviadas
          </p>
        </div>
      </div>

      {/* Main Navigation Tabs with Sliding Active Indicator */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">
        {[
          {
            id: "orders" as AdminTab,
            label: `Vista de Órdenes & Bot (${orders.length})`,
            icon: PackageCheck,
          },
          {
            id: "inventory" as AdminTab,
            label: `Productos e Inventario (${products.length})`,
            icon: Boxes,
          },
          {
            id: "lookbook" as AdminTab,
            label: `Lookbook (${lookbook.length})`,
            icon: ImageIcon,
          },
          {
            id: "customers" as AdminTab,
            label: `Clientes y Promociones (${customers.length})`,
            icon: Megaphone,
          },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative inline-flex items-center gap-2 px-5 py-3 rounded-full text-xs font-display font-bold uppercase tracking-wider transition-colors ${
                active
                  ? "text-brand-mint"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="admin-main-tab-pill"
                  transition={{ type: "spring", stiffness: 430, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#181F26] shadow-sm"
                />
              ) : null}
              <Icon className="relative z-10 w-4 h-4" />
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================================================================ */}
      {/* TAB 1: ORDERS VIEW & TELEGRAM BOT FEED                           */}
      {/* ================================================================ */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        >
      {tab === "orders" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Orders List (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {orders.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-sky-50 text-brand-blue flex items-center justify-center mx-auto">
                  <PackageCheck className="w-7 h-7" />
                </div>
                <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                  Esperando órdenes en tiempo real
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  La sincronización automática está activa. En cuanto un cliente
                  complete un pedido en la tienda, aparecerá aquí al instante
                  sin tocar ningún botón.
                </p>
              </div>
            ) : null}
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-display font-black text-base text-[#181F26]">
                        #{order.order_number}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-sky-100 text-brand-blue">
                        {FULFILLMENT_LABELS[order.fulfillment_method]}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                        {PAYMENT_LABELS[order.payment_method]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Cliente: <strong className="text-slate-800">{order.customer_name}</strong>{" "}
                      ({order.customer_email}){" "}
                      {order.customer_phone ? `· ${order.customer_phone}` : ""}
                    </p>
                  </div>

                  {/* Status selector */}
                  <div className="flex items-center gap-2">
                    <select
                      value={order.order_status}
                      onChange={(e) =>
                        void handleOrderStatusChange(
                          order.id,
                          e.target.value as OrderStatus
                        )
                      }
                      className="rounded-full border border-slate-300 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-[#181F26] focus:outline-none focus:border-brand-blue"
                    >
                      {(Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {ORDER_STATUS_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                </div>

                {/* Items */}
                <div className="space-y-1.5 text-xs">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-slate-700"
                    >
                      <span>
                        <strong>{item.quantity}×</strong> {item.product_name}
                      </span>
                      <span className="font-semibold">
                        {formatEur(item.line_total_eur)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Address & Total Footer */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="text-slate-500">
                    {order.fulfillment_method === "pickup" ? (
                      <span>
                        Retiro:{" "}
                        <strong className="text-slate-700">
                          {order.shipping_address.pickup_store ||
                            "Flagship Store"}
                        </strong>
                      </span>
                    ) : (
                      <span>
                        Destino:{" "}
                        <strong className="text-slate-700">
                          {order.shipping_address.address_line},{" "}
                          {order.shipping_address.city} (
                          {order.shipping_address.postal_code})
                        </strong>
                      </span>
                    )}
                    <div className="flex items-center gap-3 mt-1 text-[11px] text-emerald-700 font-semibold">
                      <span>✓ Correo Resend enviado</span>
                      <span>✓ Bot Admin avisado</span>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] uppercase text-slate-400 font-bold">
                      Total Orden
                    </span>
                    <span className="font-display font-black text-lg text-[#181F26]">
                      {formatEur(order.total_eur)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Live Telegram Bot Notifications Feed (4 cols) */}
          <div className="lg:col-span-4 bg-[#181F26] text-white rounded-3xl p-6 space-y-4 sticky top-28">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-mint text-[#0F172A] flex items-center justify-center">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-xs uppercase tracking-wider">
                    Bot de Notificaciones
                  </h3>
                  <span className="text-[11px] text-brand-mint">
                    Telegram Bot · Activo
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={testingBot}
                onClick={() => void handleTestTelegramBot()}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[11px] font-bold uppercase tracking-wider"
              >
                {testingBot ? "Enviando..." : "Probar Bot"}
              </button>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Cada vez que un cliente finaliza su compra, la orden llega a este
              panel y el Bot envía una alerta instantánea al administrador.
            </p>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {botLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[10px] text-brand-mint font-bold uppercase">
                    <span>Orden #{log.order_number}</span>
                    <span>
                      {new Date(log.created_at).toLocaleTimeString("es-ES", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-slate-200 whitespace-pre-line text-[11px] leading-relaxed">
                    {log.message}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* TAB 2: PRODUCTS & INVENTORY MANAGEMENT                           */}
      {/* ================================================================ */}
      {tab === "inventory" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display font-black text-lg uppercase text-[#181F26]">
              Catálogo e Inventario en Tiempo Real
            </h2>
            <button
              type="button"
              onClick={() =>
                setEditingProduct({
                  name: "",
                  subtitle: "TABLA PRO · STREET",
                  description: "",
                  category: "skateboards",
                  price_eur: 74.9,
                  stock: 15,
                  stiffness_level: 4,
                  spec_label: "POP / RIGIDEZ",
                  deck_variant: "kind-chaos",
                  image_url: "",
                  images: [],
                  featured: true,
                  active: true,
                })
              }
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Nuevo Producto
            </button>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Producto</th>
                    <th className="py-3.5 px-4">Categoría</th>
                    <th className="py-3.5 px-4">Precio</th>
                    <th className="py-3.5 px-4">Inventario (Stock)</th>
                    <th className="py-3.5 px-4">Estado</th>
                    <th className="py-3.5 px-5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-14 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                            <SkateProductVisual
                              product={prod}
                              className="w-11 h-12"
                            />
                          </div>
                          <div>
                            <div className="font-display font-bold text-xs uppercase text-[#181F26]">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {prod.subtitle}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                          {CATEGORY_LABELS[prod.category]}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-display font-bold text-xs text-[#181F26]">
                        {formatEur(prod.price_eur)}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleQuickStockChange(prod, -1)}
                            className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 font-bold text-slate-700"
                          >
                            -
                          </button>
                          <span
                            className={`min-w-[42px] text-center font-display font-bold text-xs ${
                              prod.stock <= 5
                                ? "text-rose-600"
                                : "text-[#181F26]"
                            }`}
                          >
                            {prod.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleQuickStockChange(prod, 1)}
                            className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 font-bold text-slate-700"
                          >
                            +
                          </button>
                          {prod.stock <= 5 ? (
                            <span title="Stock bajo">
                              <AlertTriangle className="w-4 h-4 text-amber-500" />
                            </span>
                          ) : null}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            prod.active
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {prod.active ? "Visible" : "Oculto"}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingProduct({
                                ...prod,
                                images: getProductGallery(prod),
                              })
                            }
                            className="p-2 rounded-xl hover:bg-sky-50 text-brand-blue"
                            title="Editar producto"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteProduct(prod.id)}
                            className="p-2 rounded-xl hover:bg-rose-50 text-rose-600"
                            title="Eliminar producto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* TAB 3: CUSTOMERS LIST & PROMOTIONS SENDER (RESEND)               */}
      {/* ================================================================ */}
      {tab === "customers" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 cols: Customer Directory */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-black text-base uppercase text-[#181F26]">
                    Lista de Clientes ({customers.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Selecciona a quiénes enviar códigos de descuento y drops.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedEmails(
                      selectedEmails.length === customers.length
                        ? []
                        : customers.map((c) => c.email)
                    )
                  }
                  className="text-xs font-bold text-brand-blue hover:underline"
                >
                  {selectedEmails.length === customers.length
                    ? "Deseleccionar todos"
                    : "Seleccionar todos"}
                </button>
              </div>

              {/* Quick add customer form */}
              <form
                onSubmit={handleAddCustomer}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1"
              >
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Nombre cliente"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                />
                <input
                  type="email"
                  required
                  value={newCustEmail}
                  onChange={(e) => setNewCustEmail(e.target.value)}
                  placeholder="correo@cliente.com"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider py-2 px-3"
                >
                  + Añadir cliente
                </button>
              </form>

              <div className="divide-y divide-slate-100">
                {customers.map((cust) => {
                  const checked = selectedEmails.includes(cust.email);
                  return (
                    <label
                      key={cust.id}
                      className="py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 px-2 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCustomerEmail(cust.email)}
                          className="rounded border-slate-300 text-brand-blue"
                        />
                        <div>
                          <div className="font-bold text-xs text-[#181F26]">
                            {cust.full_name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {cust.email} {cust.city ? `· ${cust.city}` : ""}
                          </div>
                        </div>
                      </div>
                      <div className="text-right text-xs">
                        <strong className="block text-[#181F26]">
                          {formatEur(cust.total_spent_eur)}
                        </strong>
                        <span className="text-[11px] text-slate-400">
                          {cust.orders_count} pedidos
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Sent Campaigns History */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h4 className="font-display font-bold text-xs uppercase tracking-wider text-slate-500">
                Historial de Promociones Enviadas
              </h4>
              {promotions.map((camp) => (
                <div
                  key={camp.id}
                  className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#181F26]">
                      {camp.subject}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      Código: <strong>{camp.promo_code || "N/A"}</strong> ·{" "}
                      Enviado a {camp.recipients_count} clientes
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px] uppercase">
                    Enviado
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 cols: Send Promotion Composer via Resend */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-sm space-y-4 sticky top-28">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-brand-blue text-white flex items-center justify-center">
                <Mail className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display font-black text-sm uppercase text-[#181F26]">
                  Enviar Promoción por Correo
                </h3>
                <p className="text-xs text-slate-500">
                  Vía Resend a {selectedEmails.length} clientes seleccionados
                </p>
              </div>
            </div>

            <form onSubmit={handleSendPromotion} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Asunto del correo
                </label>
                <input
                  type="text"
                  required
                  value={promoSubject}
                  onChange={(e) => setPromoSubject(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Titular del banner
                </label>
                <input
                  type="text"
                  required
                  value={promoHeadline}
                  onChange={(e) => setPromoHeadline(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Código Promo
                  </label>
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) =>
                      setPromoCode(e.target.value.toUpperCase())
                    }
                    placeholder="SWITCH15"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold uppercase text-brand-blue"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Beneficio
                  </label>
                  <input
                    type="text"
                    value={promoDiscountText}
                    onChange={(e) => setPromoDiscountText(e.target.value)}
                    placeholder="15% OFF"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mensaje para los skaters
                </label>
                <textarea
                  rows={3}
                  required
                  value={promoMessage}
                  onChange={(e) => setPromoMessage(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
                />
              </div>

              <button
                type="submit"
                disabled={sendingPromo || selectedEmails.length === 0}
                className="w-full py-3.5 rounded-full bg-brand-mint hover:bg-brand-mintHover disabled:opacity-50 text-[#0F172A] font-display font-black text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {sendingPromo
                    ? "Enviando campaña..."
                    : `Enviar Promoción (${selectedEmails.length})`}
                </span>
              </button>
            </form>

            {promoPreviewHtml ? (
              <button
                type="button"
                onClick={() => {
                  const win = window.open("", "_blank");
                  if (win) {
                    win.document.write(promoPreviewHtml);
                    win.document.close();
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-sky-50 text-brand-blue text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Abrir vista previa de la promoción enviada</span>
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* ================================================================ */}
      {/* TAB 4: LOOKBOOK VISUAL EDITOR                                    */}
      {/* ================================================================ */}
      {tab === "lookbook" ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-black text-lg uppercase text-[#181F26]">
                Editor de Imágenes del Lookbook
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Sube nuevas fotos desde tu PC o edita los textos; cada cambio se
                guarda y refleja automáticamente en la portada de la tienda.
              </p>
            </div>

            <button
              type="button"
              onClick={async () => {
                const nextOrder = lookbook.length + 1;
                const defaultImg =
                  lookbook[0]?.image_url ||
                  "https://qlgfkqpysyvfwdymmjjo.supabase.co/storage/v1/object/public/product-images/site/lookbook-street.jpg";
                const res = await fetch("/api/lookbook", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    badge: `LOOK ${nextOrder}`,
                    title: "Nueva Sesión Street",
                    gear: "Setup Oficial Switch Skate",
                    image_url: defaultImg,
                    href: "/productos",
                    sort_order: nextOrder,
                  }),
                });
                if (res.ok) {
                  const d = (await res.json()) as { item: LookbookItem };
                  setLookbook((prev) => [...prev, d.item]);
                  notify("Nueva tarjeta añadida al Lookbook");
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Añadir Tarjeta
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {lookbook.map((item, index) => {
              const isUploadingThis = uploadingLookId === item.id;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm flex flex-col"
                >
                  {/* Visual Preview + Instant File Upload Overlay */}
                  <div className="relative h-64 bg-slate-900 overflow-hidden group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />

                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white font-display font-bold text-[10px] uppercase">
                      Tarjeta #{index + 1}
                    </span>

                    {lookbook.length > 1 ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch(
                            `/api/lookbook?id=${encodeURIComponent(item.id)}`,
                            { method: "DELETE" }
                          );
                          if (res.ok) {
                            setLookbook((prev) =>
                              prev.filter((l) => l.id !== item.id)
                            );
                            notify("Tarjeta eliminada del Lookbook");
                          }
                        }}
                        title="Eliminar tarjeta"
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-rose-600/90 hover:bg-rose-600 text-white flex items-center justify-center shadow"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : null}

                    {/* Direct Photo Upload Button */}
                    <div className="absolute inset-x-3 bottom-3">
                      <label className="w-full cursor-pointer py-2.5 px-3 rounded-2xl bg-white/95 hover:bg-brand-mint text-[#0F172A] font-display font-extrabold text-[11px] uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {isUploadingThis ? "Subiendo..." : "Cambiar imagen"}
                        </span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/avif"
                          disabled={isUploadingThis}
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingLookId(item.id);
                            try {
                              const fd = new FormData();
                              fd.append("file", file);
                              const upRes = await fetch("/api/upload", {
                                method: "POST",
                                body: fd,
                              });
                              const upData = (await upRes.json()) as {
                                url?: string;
                                error?: string;
                              };
                              if (upRes.ok && upData.url) {
                                const saveRes = await fetch("/api/lookbook", {
                                  method: "PUT",
                                  headers: {
                                    "Content-Type": "application/json",
                                  },
                                  body: JSON.stringify({
                                    ...item,
                                    image_url: upData.url,
                                  }),
                                });
                                if (saveRes.ok) {
                                  const saved = (await saveRes.json()) as {
                                    item: LookbookItem;
                                  };
                                  setLookbook((prev) =>
                                    prev.map((l) =>
                                      l.id === item.id ? saved.item : l
                                    )
                                  );
                                  notify("Imagen del Lookbook actualizada en vivo");
                                }
                              } else {
                                notify(
                                  upData.error || "No se pudo subir la imagen"
                                );
                              }
                            } finally {
                              setUploadingLookId(null);
                              e.target.value = "";
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Auto-Saving Fields */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Texto del botón inferior
                        </label>
                        <input
                          type="text"
                          value={item.badge}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLookbook((prev) =>
                              prev.map((l) =>
                                l.id === item.id ? { ...l, badge: val } : l
                              )
                            );
                          }}
                          onBlur={async () => {
                            if (!item.badge.trim()) return;
                            await fetch("/api/lookbook", {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(item),
                            });
                            notify("Lookbook guardado automáticamente");
                          }}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-display font-bold uppercase text-slate-900 focus:outline-none focus:border-brand-blue"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Título (al pulsar i)
                        </label>
                        <input
                          type="text"
                          value={item.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLookbook((prev) =>
                              prev.map((l) =>
                                l.id === item.id ? { ...l, title: val } : l
                              )
                            );
                          }}
                          onBlur={async () => {
                            if (!item.title.trim()) return;
                            await fetch("/api/lookbook", {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(item),
                            });
                            notify("Lookbook guardado automáticamente");
                          }}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-900 focus:outline-none focus:border-brand-blue"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Setup del rider (detalle i)
                        </label>
                        <input
                          type="text"
                          value={item.gear}
                          onChange={(e) => {
                            const val = e.target.value;
                            setLookbook((prev) =>
                              prev.map((l) =>
                                l.id === item.id ? { ...l, gear: val } : l
                              )
                            );
                          }}
                          onBlur={async () => {
                            await fetch("/api/lookbook", {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(item),
                            });
                            notify("Lookbook guardado automáticamente");
                          }}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-brand-blue"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                          Enlace destino al hacer clic
                        </label>
                        <select
                          value={item.href}
                          onChange={async (e) => {
                            const nextHref = e.target.value;
                            const updatedItem = { ...item, href: nextHref };
                            setLookbook((prev) =>
                              prev.map((l) =>
                                l.id === item.id ? updatedItem : l
                              )
                            );
                            await fetch("/api/lookbook", {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(updatedItem),
                            });
                            notify("Enlace del Lookbook actualizado");
                          }}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-brand-blue"
                        >
                          <option value="/productos">Todo el catálogo</option>
                          <option value="/productos?categoria=skateboards">
                            Skateboards
                          </option>
                          <option value="/productos?categoria=gorros">
                            Gorros Skater
                          </option>
                          <option value="/productos?categoria=completos">
                            Completos
                          </option>
                          <option value="/productos?categoria=accesorios">
                            Accesorios / Hardware
                          </option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
        </motion.div>
      </AnimatePresence>

      {/* ================================================================ */}
      {/* MODAL: CREATE / EDIT PRODUCT                                     */}
      {/* ================================================================ */}
      <AnimatePresence>
      {editingProduct ? (
        <motion.div
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-black text-lg uppercase text-[#181F26]">
                {editingProduct.id ? "Editar Producto" : "Crear Nuevo Producto"}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="p-2 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nombre del Producto
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      name: e.target.value,
                    })
                  }
                  placeholder='Ej. SWITCH PRO DECK 8.25" o GORRO FISHERMAN'
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Categoría
                  </label>
                  <select
                    value={editingProduct.category || "skateboards"}
                    onChange={(e) => {
                      const cat = e.target.value as ProductCategory;
                      setEditingProduct({
                        ...editingProduct,
                        category: cat,
                        deck_variant:
                          cat === "gorros" ? "beanie-mint" : "kind-chaos",
                        spec_label:
                          cat === "gorros" ? "AJUSTE / GROSOR" : "POP / RIGIDEZ",
                      });
                    }}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-white"
                  >
                    {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map(
                      (c) => (
                        <option key={c} value={c}>
                          {CATEGORY_LABELS[c]}
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subtítulo corto
                  </label>
                  <input
                    type="text"
                    value={editingProduct.subtitle || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        subtitle: e.target.value,
                      })
                    }
                    placeholder="TABLA PRO · STREET"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Precio (€)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={editingProduct.price_eur ?? 0}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        price_eur: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stock (Uds)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingProduct.stock ?? 10}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stock: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nivel (1-5 ●)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    value={editingProduct.stiffness_level ?? 4}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stiffness_level: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900"
                  />
                </div>
              </div>

              {getProductGallery(editingProduct).length === 0 ? (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Estilo Visual por defecto (si no subes fotos)
                  </label>
                  <select
                    value={editingProduct.deck_variant || "kind-chaos"}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        deck_variant: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-900 bg-white"
                  >
                    {VARIANT_OPTIONS.map((v) => (
                      <option key={v.value} value={v.value}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700">
                    Fotos del Producto (1ª principal · 2ª al pasar el mouse o tocar)
                  </label>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {getProductGallery(editingProduct).length} fotos
                  </span>
                </div>

                <label className="w-full cursor-pointer rounded-xl border-2 border-dashed border-slate-300 hover:border-brand-blue bg-slate-50 hover:bg-sky-50/50 px-4 py-3 text-xs font-bold text-slate-700 flex items-center justify-center gap-2 transition-colors">
                  <Upload className="w-4 h-4 text-brand-blue" />
                  <span>
                    {uploadingImage
                      ? "Subiendo fotos..."
                      : "Subir una o varias fotos (JPG, PNG, WEBP)"}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingImage}
                    className="hidden"
                    onChange={async (e) => {
                      const files = Array.from(e.target.files || []);
                      if (files.length === 0) return;
                      setUploadingImage(true);
                      try {
                        const uploadedUrls: string[] = [];
                        for (const file of files) {
                          const fd = new FormData();
                          fd.append("file", file);
                          const res = await fetch("/api/upload", {
                            method: "POST",
                            body: fd,
                          });
                          const data = (await res.json()) as {
                            url?: string;
                            error?: string;
                          };
                          if (res.ok && data.url) {
                            uploadedUrls.push(data.url);
                          } else if (data.error) {
                            notify(data.error);
                          }
                        }

                        if (uploadedUrls.length > 0) {
                          setEditingProduct((prev) => {
                            if (!prev) return prev;
                            const current = getProductGallery(prev);
                            const nextGallery = [...current, ...uploadedUrls];
                            return {
                              ...prev,
                              images: nextGallery,
                              image_url: nextGallery[0] || "",
                            };
                          });
                          notify(
                            uploadedUrls.length === 1
                              ? "Foto añadida a la galería"
                              : `${uploadedUrls.length} fotos añadidas a la galería`
                          );
                        }
                      } finally {
                        setUploadingImage(false);
                        e.target.value = "";
                      }
                    }}
                  />
                </label>

                {getProductGallery(editingProduct).length > 0 ? (
                  <div className="grid grid-cols-4 gap-2.5 pt-1">
                    {getProductGallery(editingProduct).map((url, idx, arr) => (
                      <div
                        key={`${url}-${idx}`}
                        className="group relative h-20 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center p-1.5"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Foto ${idx + 1}`}
                          className="max-h-full max-w-full object-contain"
                        />

                        <span
                          className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                            idx === 0
                              ? "bg-[#181F26] text-brand-mint"
                              : idx === 1
                              ? "bg-brand-blue text-white"
                              : "bg-slate-800/75 text-white"
                          }`}
                        >
                          {idx === 0
                            ? "1 · Principal"
                            : idx === 1
                            ? "2 · Hover"
                            : `Foto ${idx + 1}`}
                        </span>

                        {idx > 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...arr];
                              const [picked] = next.splice(idx, 1);
                              next.unshift(picked);
                              setEditingProduct({
                                ...editingProduct,
                                images: next,
                                image_url: next[0] || "",
                              });
                            }}
                            title="Poner como principal"
                            className="absolute top-1 left-1 bg-white/90 hover:bg-white text-[#181F26] border border-slate-200 px-1.5 py-0.5 rounded text-[9px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            1ª
                          </button>
                        ) : null}

                        <button
                          type="button"
                          onClick={() => {
                            const next = arr.filter((_, i) => i !== idx);
                            setEditingProduct({
                              ...editingProduct,
                              images: next,
                              image_url: next[0] || "",
                            });
                          }}
                          title="Eliminar foto"
                          className="absolute top-1 right-1 bg-rose-600 hover:bg-rose-700 text-white w-5 h-5 text-xs font-bold flex items-center justify-center rounded-full shadow"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Descripción
                </label>
                <textarea
                  rows={2}
                  value={editingProduct.description || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.active ?? true}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        active: e.target.checked,
                      })
                    }
                  />
                  <span>Visible en tienda</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.featured ?? false}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        featured: e.target.checked,
                      })
                    }
                  />
                  <span>Destacado en Inicio</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-5 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-6 py-2.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider"
                >
                  {savingProduct ? "Guardando..." : "Guardar Producto"}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      ) : null}
      </AnimatePresence>
    </div>
  );
}
