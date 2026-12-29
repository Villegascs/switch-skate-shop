import React from "react";
import {
  getBotLogs,
  getCustomers,
  getLookbookItems,
  getOrders,
  getProducts,
  getPromotionsLog,
} from "@/lib/store";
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

  const [products, orders, customers, promotions, botLogs, lookbook] =
    await Promise.all([
      getProducts(true),
      getOrders(),
      getCustomers(),
      getPromotionsLog(),
      getBotLogs(),
      getLookbookItems(),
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
      />
    </div>
  );
}
