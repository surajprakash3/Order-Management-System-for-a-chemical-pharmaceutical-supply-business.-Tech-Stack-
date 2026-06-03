import React from "react";
import { db } from "@/lib/db";
import QuotationsClient from "./quotations-client";

export const revalidate = 0; // Live quotations data

export default async function AdminQuotationsPage() {
  const quotations = await db.quotation.findMany({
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

  return <QuotationsClient initialQuotations={quotations} />;
}
