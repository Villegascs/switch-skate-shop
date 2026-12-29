import React from "react";
import { getSessionUser } from "@/lib/session";
import { getOrders } from "@/lib/store";
import { CustomerOrdersClient } from "@/components/CustomerOrdersClient";

export const dynamic = "force-dynamic";

export default async function MisPedidosPage() {
  const user = await getSessionUser();
  let myOrders = [] as Awaited<ReturnType<typeof getOrders>>;

  if (user) {
    const allOrders = await getOrders();
    myOrders = allOrders.filter(
      (o) =>
        o.user_id === user.id ||
        o.customer_email.toLowerCase() === user.email.toLowerCase()
    );
  }

  return <CustomerOrdersClient initialOrders={myOrders} />;
}
