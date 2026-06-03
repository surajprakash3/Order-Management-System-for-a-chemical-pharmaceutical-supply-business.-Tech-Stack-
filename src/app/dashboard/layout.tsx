import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import DashboardShell from "@/components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  // Admin trying to access /dashboard is redirected to /admin/dashboard
  if (session.user?.role === "ADMIN") {
    redirect("/admin/dashboard");
  }

  return (
    <DashboardShell role="USER" userName={session.user?.name || "Seller"}>
      {children}
    </DashboardShell>
  );
}
