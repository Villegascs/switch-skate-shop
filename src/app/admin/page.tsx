import React from "react";
import {
  getBotLogs,
  getCustomers,
  getOrders,
  getProducts,
  getPromotionsLog,
} from "@/lib/store";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";
import { AdminAuthGate } from "@/components/AdminAuthGate";
import { getSessionUser } from "@/lib/session";
import { hasSupabaseServerEnv } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();

  if (hasSupabaseServerEnv() && (!user || user.role !== "admin")) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] pt-24">
        <AdminAuthGate currentUser={user} />
      </div>
    );
  }

  const [products, orders, customers, promotions, botLogs] = await Promise.all([
    getProducts(true),
    getOrders(),
    getCustomers(),
    getPromotionsLog(),
    getBotLogs(),
  ]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] pt-20">
      <AdminDashboardClient
        initialProducts={products}
        initialOrders={orders}
        initialCustomers={customers}
        initialPromotions={promotions}
        initialBotLogs={botLogs}
      />
    </div>
  );
}
