"use client";

import React, { useState } from "react";
import { adjustStock } from "@/lib/actions/inventory";
import { formatQuantity } from "@/lib/units";
import { Product, InventoryTransaction } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, PlusCircle, ArrowUpRight, ArrowDownRight, ClipboardList, Beaker } from "lucide-react";
import { toast } from "sonner";

interface InventoryClientProps {
  products: Product[];
  initialHistory: (InventoryTransaction & {
    product: Product;
    user: { name: string | null; email: string } | null;
  })[];
}

export default function InventoryClient({ products, initialHistory }: InventoryClientProps) {
  const [history, setHistory] = useState(initialHistory);
  const [isPending, setIsPending] = useState(false);

  // Form states
  const [selectedProductId, setSelectedProductId] = useState("");
  const [changeQty, setChangeQty] = useState("");
  const [adjustmentType, setAdjustmentType] = useState<"IN" | "OUT">("IN");
  const [notes, setNotes] = useState("");

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProductId) {
      toast.error("Please select a formulation to adjust.");
      return;
    }

    const qty = parseFloat(changeQty);
    if (isNaN(qty) || qty <= 0) {
      toast.error("Adjustment quantity must be a positive number.");
      return;
    }

    setIsPending(true);
    // Positive for IN, Negative for OUT
    const signedQty = adjustmentType === "IN" ? qty : -qty;

    const result = await adjustStock(selectedProductId, signedQty, notes || "Manual stock adjustment");
    setIsPending(false);

    if (result.success) {
      toast.success("Inventory adjusted successfully!");
      // Reset form
      setChangeQty("");
      setNotes("");
      
      // Real-time update history lists
      // Since it's easier to reload/revalidate, we can redirect or revalidate path. Or prepend transaction locally:
      window.location.reload(); // Simple reload is robust for refreshing all data arrays.
    } else {
      toast.error(result.error || "Failed to adjust inventory.");
    }
  };

  const getTransactionBadge = (type: string, change: number) => {
    const isPositive = change > 0;
    switch (type) {
      case "IN":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-450 bg-emerald-500/5 px-2 py-0.5 border border-emerald-500/20 rounded-md">
            <ArrowUpRight className="w-3.5 h-3.5" /> IN
          </span>
        );
      case "OUT":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-450 bg-rose-500/5 px-2 py-0.5 border border-rose-500/20 rounded-md">
            <ArrowDownRight className="w-3.5 h-3.5" /> OUT
          </span>
        );
      case "ADJUSTMENT":
        return isPositive ? (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-450 bg-cyan-500/5 px-2 py-0.5 border border-cyan-500/20 rounded-md">
            <PlusCircle className="w-3.5 h-3.5" /> Audit IN
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-450 bg-amber-500/5 px-2 py-0.5 border border-amber-500/20 rounded-md">
            <ArrowDownRight className="w-3.5 h-3.5" /> Audit OUT
          </span>
        );
      default:
        return <span className="text-xs text-slate-400">{type}</span>;
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Stock Adjustment Form (1/3 width) */}
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Stock Operations</h1>
          <p className="text-sm text-slate-400 mt-1">Adjust and log formulations inventory manually.</p>
        </div>

        <Card className="border-slate-800 bg-slate-900/40 backdrop-blur-md">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-white">Perform Adjustment</CardTitle>
            <CardDescription className="text-slate-400">
              Submit stock entry or write-off logs for audit logs.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleAdjustStock} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="adjust-product" className="text-slate-300">Select Formulation</Label>
                <Select value={selectedProductId} onValueChange={(val) => setSelectedProductId(val || "")}>
                  <SelectTrigger className="bg-slate-950 border-slate-800 text-xs">
                    <SelectValue placeholder="Search product..." />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-950 border-slate-800 text-white">
                    {products.map((prod) => (
                      <SelectItem key={prod.id} value={prod.id}>
                        {prod.name} ({prod.sku})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="adjust-type" className="text-slate-300">Operation Type</Label>
                  <Select
                    value={adjustmentType}
                    onValueChange={(val) => setAdjustmentType(val as "IN" | "OUT")}
                  >
                    <SelectTrigger className="bg-slate-950 border-slate-800 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-950 border-slate-800 text-white">
                      <SelectItem value="IN">Inward (Add Stock)</SelectItem>
                      <SelectItem value="OUT">Outward (Remove Stock)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adjust-qty" className="text-slate-300">Quantity</Label>
                  <Input
                    id="adjust-qty"
                    type="number"
                    step="any"
                    value={changeQty}
                    onChange={(e) => setChangeQty(e.target.value)}
                    placeholder="Enter amount..."
                    className="bg-slate-950 border-slate-800 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjust-notes" className="text-slate-300">Audit Notes / Reason</Label>
                <Input
                  id="adjust-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="E.g., Vendor Restock, Audit Adjustment"
                  className="bg-slate-950 border-slate-800 text-xs"
                  required
                />
              </div>

              <Button
                type="submit"
                disabled={isPending}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold flex justify-center items-center rounded-xl cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Recording...
                  </>
                ) : (
                  "Post Operation"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History (2/3 width) */}
      <div className="xl:col-span-2 space-y-4">
        <Card className="border-slate-800 bg-slate-900/30 backdrop-blur-md">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-base font-semibold text-white">Historical Logs</CardTitle>
              <CardDescription className="text-slate-450">
                Audit ledger representing all stock transactions.
              </CardDescription>
            </div>
            <ClipboardList className="w-5 h-5 text-slate-550 shrink-0" />
          </CardHeader>
          <CardContent className="p-0">
            {history.length === 0 ? (
              <div className="text-center py-16 text-slate-500">No stock logs found.</div>
            ) : (
              <Table>
                <TableHeader className="border-slate-850 hover:bg-transparent">
                  <TableRow className="border-slate-850">
                    <TableHead className="text-slate-450">Date</TableHead>
                    <TableHead className="text-slate-450">Product Name</TableHead>
                    <TableHead className="text-slate-450">SKU Code</TableHead>
                    <TableHead className="text-slate-450">Operation</TableHead>
                    <TableHead className="text-slate-450">Change Amount</TableHead>
                    <TableHead className="text-slate-450">User</TableHead>
                    <TableHead className="text-slate-450 max-w-xs">Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((tx) => (
                    <TableRow key={tx.id} className="border-slate-850 hover:bg-slate-900/10">
                      <TableCell className="text-slate-450 text-[10px] whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="font-semibold text-slate-200 text-xs truncate max-w-[140px]">
                        {tx.product.name}
                      </TableCell>
                      <TableCell className="font-mono text-slate-450 text-[11px] uppercase">
                        {tx.product.sku}
                      </TableCell>
                      <TableCell className="text-xs">
                        {getTransactionBadge(tx.type, Number(tx.changeQuantity))}
                      </TableCell>
                      <TableCell className={`text-xs font-bold font-mono ${Number(tx.changeQuantity) >= 0 ? "text-emerald-400" : "text-rose-450"}`}>
                        {Number(tx.changeQuantity) >= 0 ? "+" : ""}
                        {formatQuantity(tx.changeQuantity, tx.product.baseUnit as any)}
                      </TableCell>
                      <TableCell className="text-slate-400 text-xs truncate max-w-[100px]">
                        {tx.user?.name || "System"}
                      </TableCell>
                      <TableCell className="text-slate-450 text-xs truncate max-w-[150px]" title={tx.notes || ""}>
                        {tx.notes}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
