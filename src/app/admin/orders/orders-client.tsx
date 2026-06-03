"use client";

import React, { useState } from "react";
import { updateOrderStatus } from "@/lib/actions/orders";
import { formatQuantity } from "@/lib/units";
import { Order, OrderItem, Product, OrderStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ChevronDown, Eye, Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

interface OrderWithItems extends Order {
  user: { name: string | null; email: string };
  items: (OrderItem & { product: Product })[];
}

interface OrdersClientProps {
  initialOrders: OrderWithItems[];
}

export default function OrdersClient({ initialOrders }: OrdersClientProps) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [isPending, setIsPending] = useState(false);
  
  // Details Modal
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);

  const handleUpdateStatus = async (orderId: string, status: OrderStatus) => {
    setIsPending(true);
    const result = await updateOrderStatus(orderId, status);
    setIsPending(false);

    if (result.success) {
      toast.success(`Order status updated to ${status}`);
      // Update local state list
      setOrders(
        orders.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status });
      }
    } else {
      toast.error(result.error || "Failed to update status.");
    }
  };

  const handleViewDetails = (order: OrderWithItems) => {
    setSelectedOrder(order);
    setDetailsOpen(true);
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/5">Pending</Badge>;
      case "APPROVED":
        return <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/5">Approved</Badge>;
      case "REJECTED":
        return <Badge variant="outline" className="border-rose-500/30 text-rose-450 bg-rose-500/5">Rejected</Badge>;
      case "COMPLETED":
        return <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 bg-indigo-500/5">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Order Desk</h1>
        <p className="text-sm text-slate-400 mt-1">Review, authorize, and fulfill customer order logs.</p>
      </div>

      {/* Orders Table */}
      <Card className="border-slate-800 bg-slate-900/30 backdrop-blur-md">
        <CardContent className="p-0">
          {orders.length === 0 ? (
            <div className="text-center py-16 text-slate-500">
              <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-slate-650" />
              No orders submitted in the database.
            </div>
          ) : (
            <Table>
              <TableHeader className="border-slate-850 hover:bg-transparent">
                <TableRow className="border-slate-850">
                  <TableHead className="text-slate-450">Order ID</TableHead>
                  <TableHead className="text-slate-450">Seller/Agent</TableHead>
                  <TableHead className="text-slate-450">Date Submitted</TableHead>
                  <TableHead className="text-slate-450">Total Amount</TableHead>
                  <TableHead className="text-slate-450">Status</TableHead>
                  <TableHead className="text-slate-450 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id} className="border-slate-850 hover:bg-slate-900/10">
                    <TableCell className="font-semibold text-slate-200 text-xs">
                      {order.orderNumber}
                    </TableCell>
                    <TableCell className="text-slate-300 text-xs">
                      {order.user.name}
                      <span className="block text-[10px] text-slate-500 font-normal">{order.user.email}</span>
                    </TableCell>
                    <TableCell className="text-slate-400 text-xs">
                      {new Date(order.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-bold text-white text-xs">
                      ${Number(order.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </TableCell>
                    <TableCell className="text-xs">{getStatusBadge(order.status)}</TableCell>
                    <TableCell className="text-right text-xs">
                      <div className="flex justify-end items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDetails(order)}
                          className="h-8 text-xs font-semibold text-cyan-400 hover:bg-cyan-500/10 cursor-pointer rounded-lg gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </Button>

                        {/* Status Change Dropdown */}
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="outline"
                                size="sm"
                                className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs flex items-center gap-1 cursor-pointer rounded-lg"
                                disabled={isPending}
                              />
                            }
                          >
                            Update Status <ChevronDown className="w-3 h-3" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="bg-slate-950 border-slate-800 text-white">
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(order.id, "PENDING")}
                              className="hover:bg-slate-800 text-xs cursor-pointer"
                            >
                              Mark Pending
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(order.id, "APPROVED")}
                              className="hover:bg-slate-800 text-xs cursor-pointer text-emerald-400"
                            >
                              Mark Approved
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(order.id, "COMPLETED")}
                              className="hover:bg-slate-800 text-xs cursor-pointer text-indigo-400"
                            >
                              Mark Completed
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleUpdateStatus(order.id, "REJECTED")}
                              className="hover:bg-slate-800 text-xs cursor-pointer text-rose-450"
                            >
                              Mark Rejected (Return Stock)
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* View Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-xl">
          <DialogHeader>
            <DialogTitle>Order Details: {selectedOrder?.orderNumber}</DialogTitle>
            <DialogDescription className="text-slate-450 flex items-center justify-between mt-1">
              <span>Submitted by {selectedOrder?.user.name} ({selectedOrder?.user.email})</span>
              {selectedOrder && getStatusBadge(selectedOrder.status)}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-2">
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                <Table>
                  <TableHeader className="border-slate-800 bg-slate-950/60 hover:bg-transparent">
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-450 text-xs">Formulation</TableHead>
                      <TableHead className="text-slate-450 text-xs">SKU</TableHead>
                      <TableHead className="text-slate-450 text-xs text-right">Quantity Ordered</TableHead>
                      <TableHead className="text-slate-450 text-xs text-right">Base Amount</TableHead>
                      <TableHead className="text-slate-450 text-xs text-right">Item Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items.map((item) => (
                      <TableRow key={item.id} className="border-slate-800/55">
                        <TableCell className="font-semibold text-slate-200 text-xs">{item.product.name}</TableCell>
                        <TableCell className="font-mono text-slate-450 text-[10px] uppercase">{item.product.sku}</TableCell>
                        <TableCell className="text-right font-bold text-slate-250 text-xs font-mono">
                          {Number(item.selectedQuantity).toLocaleString()} {item.selectedUnit}
                          <span className="block text-[9px] text-slate-500 font-normal mt-0.5">
                            (= {formatQuantity(item.quantity, item.product.baseUnit as any)})
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-slate-400 text-xs font-mono">
                          ${Number(item.pricePerUnit).toFixed(4)} / {item.product.baseUnit}
                        </TableCell>
                        <TableCell className="text-right text-white font-bold text-xs font-mono">
                          ${Number(item.totalPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Summary Row */}
                    <TableRow className="bg-slate-950/40 hover:bg-transparent">
                      <TableCell colSpan={4} className="text-right text-xs font-bold text-slate-400">Total Order Amount:</TableCell>
                      <TableCell className="text-right text-cyan-400 font-extrabold text-sm font-mono">
                        ${Number(selectedOrder.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-950/20 p-3 rounded-xl border border-slate-800/40">
                <div>
                  <p className="text-slate-500 uppercase tracking-wider font-semibold text-[10px]">Submitted Date</p>
                  <p className="text-slate-350 mt-0.5">{new Date(selectedOrder.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-slate-500 uppercase tracking-wider font-semibold text-[10px]">Operational Status</p>
                  <p className="text-slate-350 mt-0.5">{selectedOrder.status}</p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              onClick={() => setDetailsOpen(false)}
              className="bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl cursor-pointer"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
