import React from "react";
import { db } from "@/lib/db";
import InventoryClient from "./inventory-client";

export const revalidate = 0; // Disable static caching so inventory logs are always live

export default async function AdminInventoryPage() {
  const products = await db.product.findMany({
    orderBy: { name: "asc" },
  });

  const history = await db.inventoryTransaction.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      product: true,
      user: {
        select: {
          name: true,
          email: true,
        },
      },
    },
  });

  return <InventoryClient products={products} initialHistory={history} />;
}
