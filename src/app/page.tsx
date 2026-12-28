import React from "react";
import { getProducts } from "@/lib/store";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const products = await getProducts(false);
  return <HomeClient products={products} />;
}
