import React from "react";
import { getLookbookItems, getProducts } from "@/lib/store";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, lookbookItems] = await Promise.all([
    getProducts(false),
    getLookbookItems(),
  ]);
  return <HomeClient products={products} lookbookItems={lookbookItems} />;
}
