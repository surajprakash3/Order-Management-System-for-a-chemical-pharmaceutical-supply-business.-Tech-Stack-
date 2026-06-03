"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { 
  Beaker, 
  LayoutDashboard, 
  ShoppingCart, 
  FileText, 
  Database, 
  History, 
  LogOut, 
  Menu, 
  X, 
  User as UserIcon, 
  Shield,
  Activity,
  Sun,
  Moon
} from "lucide-react";
import { useTheme } from "next-themes";

interface SidebarItem {
  name: string;
  href: string;
  icon: React.ComponentType<any>;
}

export default function DashboardShell({
  children,
  role,
  userName,
}: {
  children: React.ReactNode;
  role: "ADMIN" | "USER";
  userName: string;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  const adminItems: SidebarItem[] = [
    { name: "Overview", href: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Products CRUD", href: "/admin/products", icon: Beaker },
    { name: "Inventory Logs", href: "/admin/inventory", icon: Database },
    { name: "Order Desk", href: "/admin/orders", icon: ShoppingCart },
    { name: "Quotation Desk", href: "/admin/quotations", icon: FileText },
  ];

  const userItems: SidebarItem[] = [
    { name: "Browse Products", href: "/dashboard/products", icon: Beaker },
    { name: "Order History", href: "/dashboard/history", icon: History },
  ];

  const navItems = role === "ADMIN" ? adminItems : userItems;

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 bg-slate-900/60 backdrop-blur-md border-r border-slate-800/80 z-20">
        <div className="flex h-16 items-center px-6 border-b border-slate-800/80 gap-2">
          <Beaker className="h-6 w-6 text-cyan-400" />
          <span className="font-bold text-lg bg-gradient-to-r from-white to-cyan-300 bg-clip-text text-transparent">
            PharmaFlow OS
          </span>
        </div>
        <div className="flex-1 flex flex-col justify-between p-4 overflow-y-auto">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 border border-transparent"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="space-y-4 pt-4 border-t border-slate-800/60">
            <div className="flex items-center gap-3 px-4 py-2 bg-slate-950/40 rounded-xl border border-slate-800/40">
              {role === "ADMIN" ? (
                <Shield className="h-5 w-5 text-cyan-400 shrink-0" />
              ) : (
                <UserIcon className="h-5 w-5 text-violet-400 shrink-0" />
              )}
              <div className="overflow-hidden">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  {role} PANEL
                </p>
                <p className="text-sm font-medium text-slate-200 truncate">
                  {userName}
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              onClick={() => logOut()}
              className="w-full flex items-center justify-start gap-3 px-4 py-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent rounded-xl text-sm font-medium cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content wrapper */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="sticky top-0 bg-slate-950/80 backdrop-blur-md border-b border-slate-900 z-10 h-16 flex items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg text-slate-400 hover:bg-slate-900 border border-slate-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-semibold text-slate-100 capitalize">
              {pathname.split("/").pop()?.replace(/-/g, " ") || "Dashboard"}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="text-slate-400 hover:text-slate-200"
            >
              <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-900/60 rounded-full border border-slate-800 text-xs text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              Console Connected
            </div>
          </div>
        </header>

        {/* Dynamic page content */}
        <main className="flex-1 p-6 md:p-8 space-y-6">
          {children}
        </main>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden bg-slate-950/80 backdrop-blur-sm">
          <div className="relative flex flex-col w-full max-w-xs p-6 bg-slate-900 border-r border-slate-800">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-lg text-slate-400 hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 mb-8 mt-2">
              <Beaker className="h-6 w-6 text-cyan-400" />
              <span className="font-bold text-lg text-white">PharmaFlow OS</span>
            </div>
            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
                        : "text-slate-400 hover:text-white hover:bg-slate-800/40 border border-transparent"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-slate-800 space-y-4">
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-950/40 rounded-xl border border-slate-800/40">
                {role === "ADMIN" ? (
                  <Shield className="h-5 w-5 text-cyan-400 shrink-0" />
                ) : (
                  <UserIcon className="h-5 w-5 text-violet-400 shrink-0" />
                )}
                <div>
                  <p className="text-xs text-slate-500 font-semibold uppercase">{role}</p>
                  <p className="text-sm font-medium text-slate-200">{userName}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logOut();
                }}
                className="w-full flex items-center justify-start gap-3 px-4 py-3 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent rounded-xl text-sm"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
