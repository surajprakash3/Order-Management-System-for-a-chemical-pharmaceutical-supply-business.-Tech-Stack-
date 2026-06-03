import React from "react";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import HistoryClient from "./history-client";

export const revalidate = 0; // Live logs

export default async function SellerHistoryPage() {
  const session = await auth();
  if (!session) {
    redirect("/login");
  }

  const userId = session.user.id;

  const orders = await db.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  const quotations = await db.quotation.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: {
      items: {
        include: {
          product: true,
        },
      },
    },
  });

  return <HistoryClient orders={orders} quotations={quotations} />;
}
