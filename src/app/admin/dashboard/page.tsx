import React from "react";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  ShoppingCart, 
  FileText, 
  TrendingUp, 
  AlertTriangle, 
  Beaker, 
  Calendar,
  DollarSign
} from "lucide-react";
import DashboardCharts from "@/components/dashboard-charts";
import { formatQuantity } from "@/lib/units";

export const revalidate = 0; // Disable static caching so dashboard is always live

export default async function AdminDashboardPage() {
  // Default/fallback values
  let totalOrdersCount = 0;
  let pendingQuotationsCount = 0;
  let totalRevenue = 0;
  let products: any[] = [];
  let lowStockProducts: any[] = [];
  let lowStockCount = 0;
  let orderStatusData = [
    { name: "Pending", value: 0 },
    { name: "Approved", value: 0 },
    { name: "Rejected", value: 0 },
    { name: "Completed", value: 0 },
  ];
  let stockLevelData: any[] = [];
  let recentOrders: any[] = [];
  let dbUnavailable = false;

  try {
    // 1. Fetch KPI Statistics
    totalOrdersCount = await db.order.count();

    pendingQuotationsCount = await db.quotation.count({
      where: { status: "PENDING" },
    });

    const approvedOrders = await db.order.findMany({
      where: { status: { in: ["APPROVED", "COMPLETED"] } },
      select: { totalAmount: true },
    });

    totalRevenue = approvedOrders.reduce(
      (sum, order) => sum + Number(order.totalAmount),
      0
    );

    products = await db.product.findMany();

    // Low stock check: weight < 10000g (10kg), volume < 10000mL (10L), count < 100 items
    lowStockProducts = products.filter((p) => {
      const stock = Number(p.stockQuantity);
      if (p.baseUnit === "g" && stock < 10000) return true;
      if (p.baseUnit === "mL" && stock < 10000) return true;
      if (p.baseUnit === "item" && stock < 100) return true;
      return false;
    });

    lowStockCount = lowStockProducts.length;

    // 2. Fetch data for Status Distribution Pie Chart
    const pendingOrders = await db.order.count({ where: { status: "PENDING" } });
    const approvedOrdersCount = await db.order.count({ where: { status: "APPROVED" } });
    const rejectedOrders = await db.order.count({ where: { status: "REJECTED" } });
    const completedOrders = await db.order.count({ where: { status: "COMPLETED" } });

    orderStatusData = [
      { name: "Pending", value: pendingOrders },
      { name: "Approved", value: approvedOrdersCount },
      { name: "Rejected", value: rejectedOrders },
      { name: "Completed", value: completedOrders },
    ];

    // 3. Fetch data for Stock Level Bar Chart
    stockLevelData = products.map((p) => ({
      name: p.name.split(" ")[0], // Use short name
      stock: Number(p.stockQuantity),
      unit: p.baseUnit,
    }));

    // 4. Fetch 5 Recent Orders
    recentOrders = await db.order.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });
  } catch (err) {
    dbUnavailable = true;
    console.error("[admin/dashboard] Database unavailable, falling back to safe defaults:", err);
    // keep fallback values (zeros / empty arrays)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/5">Pending</Badge>;
      case "APPROVED":
        return <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/5">Approved</Badge>;
      case "REJECTED":
        return <Badge variant="outline" className="border-rose-500/30 text-rose-400 bg-rose-500/5">Rejected</Badge>;
      case "COMPLETED":
        return <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 bg-indigo-500/5">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {dbUnavailable && (
        <div className="p-3 rounded-lg bg-rose-900/40 border border-rose-700 text-rose-200">
          <strong className="font-semibold">Database unreachable:</strong>
          <span className="ml-2 text-sm">Showing fallback values. Check your database connection and network/DNS settings.</span>
        </div>
      )}
      {/* Title & Metadata */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">System Operations</h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time summary of orders, requests, and inventory status.
        </p>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI: Total Revenue */}
        <Card className="border-slate-800 bg-slate-900/40 backdrop-blur-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Revenue
            </CardTitle>
            <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              ${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-slate-500 mt-1">From approved & completed orders</p>
          </CardContent>
        </Card>

        {/* KPI: Total Orders */}
        <Card className="border-slate-800 bg-slate-900/40 backdrop-blur-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Orders Desk
            </CardTitle>
            <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
              <ShoppingCart className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{totalOrdersCount}</div>
            <p className="text-xs text-slate-500 mt-1">Total submitted order requests</p>
          </CardContent>
        </Card>

        {/* KPI: Pending Quotations */}
        <Card className="border-slate-800 bg-slate-900/40 backdrop-blur-md">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Pending Quotes
            </CardTitle>
            <div className="p-1.5 rounded-lg bg-violet-500/10 text-violet-400 border border-violet-500/20">
              <FileText className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{pendingQuotationsCount}</div>
            <p className="text-xs text-slate-500 mt-1">Awaiting price approval / review</p>
          </CardContent>
        </Card>

        {/* KPI: Low Stock Alerts */}
        <Card className={`border-slate-800 bg-slate-900/40 backdrop-blur-md ${lowStockCount > 0 ? "border-amber-500/20 bg-amber-500/[0.02]" : ""}`}>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Low Stock Alerts
            </CardTitle>
            <div className={`p-1.5 rounded-lg border ${lowStockCount > 0 ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-slate-800 text-slate-400 border-slate-700"}`}>
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${lowStockCount > 0 ? "text-amber-400" : "text-white"}`}>
              {lowStockCount}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {lowStockCount > 0 ? "Critical replenishment needed" : "All products within range"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Interactive Recharts Graph Panel */}
      <DashboardCharts orderStatusData={orderStatusData} stockLevelData={stockLevelData} />

      {/* Tables Row: Recent Orders & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders Table (2/3 width on desktop) */}
        <Card className="lg:col-span-2 border-slate-800 bg-slate-900/40 backdrop-blur-md">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-white">Recent Order Submissions</CardTitle>
            <CardDescription className="text-slate-400">Review latest requests submitted by sellers.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <div className="text-slate-500 text-sm text-center py-8">No order submissions.</div>
            ) : (
              <Table>
                <TableHeader className="border-slate-800 hover:bg-transparent">
                  <TableRow className="border-slate-800">
                    <TableHead className="text-slate-450">Order ID</TableHead>
                    <TableHead className="text-slate-450">Seller</TableHead>
                    <TableHead className="text-slate-450">Date</TableHead>
                    <TableHead className="text-slate-450">Total Amount</TableHead>
                    <TableHead className="text-slate-450 text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.map((order) => (
                    <TableRow key={order.id} className="border-slate-800/60 hover:bg-slate-900/30">
                      <TableCell className="font-semibold text-slate-200 text-xs">
                        {order.orderNumber}
                      </TableCell>
                      <TableCell className="text-slate-300 text-xs">{order.user.name}</TableCell>
                      <TableCell className="text-slate-400 text-xs">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-bold text-white text-xs">
                        ${Number(order.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        {getStatusBadge(order.status)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Low Stock Alerts (1/3 width on desktop) */}
        <Card className="border-slate-800 bg-slate-900/40 backdrop-blur-md">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-white">Low Stock Alerts</CardTitle>
            <CardDescription className="text-slate-400">Replenish these items immediately.</CardDescription>
          </CardHeader>
          <CardContent>
            {lowStockProducts.length === 0 ? (
              <div className="text-slate-500 text-sm text-center py-8">
                All inventory quantities are above minimum thresholds.
              </div>
            ) : (
              <div className="space-y-4">
                {lowStockProducts.slice(0, 5).map((prod) => (
                  <div key={prod.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-850">
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                        <Beaker className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-200 truncate w-32">{prod.name}</p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{prod.sku}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-rose-400">
                        {formatQuantity(prod.stockQuantity, prod.baseUnit as any)}
                      </p>
                      <p className="text-[10px] text-slate-500">Remaining</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
