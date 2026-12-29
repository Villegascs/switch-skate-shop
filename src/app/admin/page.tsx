import React from "react";
import {
  getBotLogs,
  getCustomers,
  getLookbookItems,
  getOrders,
  getProducts,
  getPromotionsLog,
  getShippingMethods,
  getShippingZones,
} from "@/lib/store";
import {
  isResendConfigured,
  isTelegramConfigured,
} from "@/lib/notifications";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { AdminAuthGate } from "@/components/AdminAuthGate";
import { getSessionUser, isStrictAdminUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();

  if (!isStrictAdminUser(user)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <AdminAuthGate currentUser={user} />
      </div>
    );
  }

  const [
    products,
    orders,
    customers,
    promotions,
    botLogs,
    lookbook,
    shippingZones,
    shippingMethods,
  ] = await Promise.all([
    getProducts(true),
    getOrders(),
    getCustomers(),
    getPromotionsLog(),
    getBotLogs(),
    getLookbookItems(),
    getShippingZones(),
    getShippingMethods(),
  ]);

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <AdminDashboardClient
        initialProducts={products}
        initialOrders={orders}
        initialCustomers={customers}
        initialPromotions={promotions}
        initialBotLogs={botLogs}
        initialLookbook={lookbook}
        initialShippingZones={shippingZones}
        initialShippingMethods={shippingMethods}
        servicesConfigured={{
          resend: isResendConfigured(),
          telegram: isTelegramConfigured(),
        }}
      />
    </div>
  );
}
