import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard-shell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  if (session.user?.role !== "ADMIN") {
    redirect("/dashboard/products");
  }

  return (
    <DashboardShell role="ADMIN" userName={session.user?.name || "Admin"}>
      {children}
    </DashboardShell>
  );
}
