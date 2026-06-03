import React from "react";
import { db } from "@/lib/db";
import CatalogClient from "./catalog-client";

export const revalidate = 0; // Live catalog changes

export default async function SellerCatalogPage() {
  const products = await db.product.findMany({
    orderBy: { name: "asc" },
  });

  return <CatalogClient products={products} />;
}
