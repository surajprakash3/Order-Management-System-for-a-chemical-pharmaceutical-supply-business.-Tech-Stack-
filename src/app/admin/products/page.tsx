import React from "react";
import { db } from "@/lib/db";
import ProductsClient from "./products-client";

export const revalidate = 0; // Disable static caching for live catalog edits

export default async function AdminProductsPage() {
  const products = await db.product.findMany({
    orderBy: { createdAt: "desc" },
  });

  return <ProductsClient initialProducts={products} />;
}
