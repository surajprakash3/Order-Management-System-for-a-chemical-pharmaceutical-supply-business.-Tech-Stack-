import React from "react";
import { db } from "@/lib/db";
import OrdersClient from "./orders-client";

export const revalidate = 0; // Live orders data

export default async function AdminOrdersPage() {
  const orders = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          name: true,
          email: true,
        },
      },
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  return <OrdersClient initialOrders={orders} />;
}
