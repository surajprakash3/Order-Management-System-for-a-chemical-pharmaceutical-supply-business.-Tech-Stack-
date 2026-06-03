"use client";

import React, { useState } from "react";
import { convertQuotationToOrder } from "@/lib/actions/quotations";
import { formatQuantity } from "@/lib/units";
import { Order, OrderItem, Quotation, QuotationItem, Product, OrderStatus, QuotationStatus } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Eye, Loader2, ShoppingCart, FileText, Calendar, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";

interface OrderWithItems extends Order {
  items: (OrderItem & { product: Product })[];
}

interface QuotationWithItems extends Quotation {
  items: (QuotationItem & { product: Product })[];
}

interface HistoryClientProps {
  orders: OrderWithItems[];
  quotations: QuotationWithItems[];
}

export default function HistoryClient({ orders: initialOrders, quotations: initialQuotations }: HistoryClientProps) {
  const [orders, setOrders] = useState<OrderWithItems[]>(initialOrders);
  const [quotations, setQuotations] = useState<QuotationWithItems[]>(initialQuotations);
  const [isPending, setIsPending] = useState(false);
  const [actionPendingId, setActionPendingId] = useState<string | null>(null);

  // Modals state
  const [orderOpen, setOrderOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<OrderWithItems | null>(null);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [selectedQuotation, setSelectedQuotation] = useState<QuotationWithItems | null>(null);

  const handleConvertToOrder = async (quotationId: string) => {
    setActionPendingId(quotationId);
    setIsPending(true);
    const result = await convertQuotationToOrder(quotationId);
    setIsPending(false);
    setActionPendingId(null);

    if (result.success && result.order) {
      toast.success(`Successfully converted to Direct Order: ${result.order.orderNumber}`);
      
      // Update quotations status locally
      setQuotations(
        quotations.map((q) =>
          q.id === quotationId ? { ...q, status: "CONVERTED_TO_ORDER" as QuotationStatus } : q
        )
      );

      // Append order locally or refresh window
      window.location.reload(); // Simple reload handles complete data syncing cleanly!
    } else {
      toast.error(result.error || "Failed to convert quotation.");
    }
  };

  const handleViewOrder = (order: OrderWithItems) => {
    setSelectedOrder(order);
    setOrderOpen(true);
  };

  const handleViewQuotation = (quote: QuotationWithItems) => {
    setSelectedQuotation(quote);
    setQuoteOpen(true);
  };

  const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/5">Pending Approval</Badge>;
      case "APPROVED":
        return <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/5">Approved</Badge>;
      case "REJECTED":
        return <Badge variant="outline" className="border-rose-500/30 text-rose-455 bg-rose-500/5">Rejected</Badge>;
      case "COMPLETED":
        return <Badge variant="outline" className="border-indigo-500/30 text-indigo-455 bg-indigo-500/5">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getQuotationStatusBadge = (status: QuotationStatus) => {
    switch (status) {
      case "PENDING":
        return <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/5">Pending Review</Badge>;
      case "APPROVED":
        return <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 bg-emerald-500/5">Approved (Can Order)</Badge>;
      case "REJECTED":
        return <Badge variant="outline" className="border-rose-500/30 text-rose-455 bg-rose-500/5">Rejected</Badge>;
      case "CONVERTED_TO_ORDER":
        return <Badge variant="outline" className="border-indigo-500/30 text-indigo-400 bg-indigo-500/5">Converted to Order</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">Tracking & Ledger</h1>
        <p className="text-sm text-slate-400 mt-1">Monitor the fulfillment process and review active proposals.</p>
      </div>

      <Tabs defaultValue="orders" className="w-full">
        <TabsList className="bg-slate-900 border-slate-800 text-white rounded-xl mb-4 p-1">
          <TabsTrigger value="orders" className="rounded-lg text-xs font-semibold px-4 py-2 cursor-pointer transition-all data-[state=active]:bg-cyan-500/10 data-[state=active]:text-cyan-400 data-[state=active]:border-cyan-500/20 border border-transparent">
            Orders Desk ({orders.length})
          </TabsTrigger>
          <TabsTrigger value="quotations" className="rounded-lg text-xs font-semibold px-4 py-2 cursor-pointer transition-all data-[state=active]:bg-cyan-500/10 data-[state=active]:text-cyan-400 data-[state=active]:border-cyan-500/20 border border-transparent">
            Quotations Desk ({quotations.length})
          </TabsTrigger>
        </TabsList>

        {/* Orders Tab */}
        <TabsContent value="orders">
          <Card className="border-slate-800 bg-slate-900/30 backdrop-blur-md">
            <CardContent className="p-0">
              {orders.length === 0 ? (
                <div className="text-center py-16 text-slate-500">
                  <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-slate-650" />
                  No submitted orders found.
                </div>
              ) : (
                <Table>
                  <TableHeader className="border-slate-850 hover:bg-transparent">
                    <TableRow className="border-slate-850">
                      <TableHead className="text-slate-450">Order Number</TableHead>
                      <TableHead className="text-slate-455">Date Submitted</TableHead>
                      <TableHead className="text-slate-455">Items Count</TableHead>
                      <TableHead className="text-slate-455">Total Value</TableHead>
                      <TableHead className="text-slate-455">Fulfillment Status</TableHead>
                      <TableHead className="text-slate-455 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((order) => (
                      <TableRow key={order.id} className="border-slate-850 hover:bg-slate-900/10">
                        <TableCell className="font-semibold text-slate-200 text-xs">
                          {order.orderNumber}
                        </TableCell>
                        <TableCell className="text-slate-400 text-xs">
                          {new Date(order.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-slate-300 text-xs">
                          {order.items.length} formulate(s)
                        </TableCell>
                        <TableCell className="font-bold text-white text-xs font-mono">
                          ${Number(order.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-xs">{getOrderStatusBadge(order.status)}</TableCell>
                        <TableCell className="text-right text-xs">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleViewOrder(order)}
                            className="h-8 font-semibold text-cyan-400 hover:bg-cyan-500/10 cursor-pointer rounded-lg gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Quotations Tab */}
        <TabsContent value="quotations">
          <Card className="border-slate-800 bg-slate-900/30 backdrop-blur-md">
            <CardContent className="p-0">
              {quotations.length === 0 ? (
                <div className="text-center py-16 text-slate-500">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-slate-655" />
                  No submitted quotations found.
                </div>
              ) : (
                <Table>
                  <TableHeader className="border-slate-850 hover:bg-transparent">
                    <TableRow className="border-slate-850">
                      <TableHead className="text-slate-450">Quotation ID</TableHead>
                      <TableHead className="text-slate-455">Date Submitted</TableHead>
                      <TableHead className="text-slate-455">Items Count</TableHead>
                      <TableHead className="text-slate-455">Total Estimate</TableHead>
                      <TableHead className="text-slate-455">Review Status</TableHead>
                      <TableHead className="text-slate-455 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quotations.map((quote) => (
                      <TableRow key={quote.id} className="border-slate-850 hover:bg-slate-900/10">
                        <TableCell className="font-semibold text-slate-200 text-xs">
                          {quote.quotationNumber}
                        </TableCell>
                        <TableCell className="text-slate-400 text-xs">
                          {new Date(quote.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-slate-300 text-xs">
                          {quote.items.length} formulations(s)
                        </TableCell>
                        <TableCell className="font-bold text-white text-xs font-mono">
                          ${Number(quote.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </TableCell>
                        <TableCell className="text-xs">{getQuotationStatusBadge(quote.status)}</TableCell>
                        <TableCell className="text-right text-xs">
                          <div className="flex justify-end items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewQuotation(quote)}
                              className="h-8 font-semibold text-cyan-400 hover:bg-cyan-500/10 cursor-pointer rounded-lg gap-1"
                            >
                              <Eye className="w-3.5 h-3.5" /> Details
                            </Button>
                            {quote.status === "APPROVED" && (
                              <Button
                                size="sm"
                                onClick={() => handleConvertToOrder(quote.id)}
                                disabled={isPending}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs h-8 cursor-pointer rounded-lg gap-1"
                              >
                                {isPending && actionPendingId === quote.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                )}
                                Purchase
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* View Order Details Dialog */}
      <Dialog open={orderOpen} onOpenChange={setOrderOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-xl">
          <DialogHeader>
            <DialogTitle>Order Invoice: {selectedOrder?.orderNumber}</DialogTitle>
            <DialogDescription className="text-slate-450 flex items-center justify-between mt-1">
              <span>Submitted Date: {selectedOrder && new Date(selectedOrder.createdAt).toLocaleString()}</span>
              {selectedOrder && getOrderStatusBadge(selectedOrder.status)}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4 py-1">
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                <Table>
                  <TableHeader className="border-slate-800 bg-slate-950/60 hover:bg-transparent">
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-450 text-xs">Formulation</TableHead>
                      <TableHead className="text-slate-450 text-xs text-right">Quantity</TableHead>
                      <TableHead className="text-slate-455 text-xs text-right">Unit Price</TableHead>
                      <TableHead className="text-slate-455 text-xs text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items.map((item) => (
                      <TableRow key={item.id} className="border-slate-800/60">
                        <TableCell className="font-semibold text-slate-200 text-xs">
                          {item.product.name}
                          <span className="block text-[9px] text-slate-500 uppercase mt-0.5">{item.product.sku}</span>
                        </TableCell>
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
                    <TableRow className="bg-slate-950/40 hover:bg-transparent">
                      <TableCell colSpan={3} className="text-right text-xs font-bold text-slate-400">Total Price:</TableCell>
                      <TableCell className="text-right text-cyan-400 font-extrabold text-sm font-mono">
                        ${Number(selectedOrder.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button
              onClick={() => setOrderOpen(false)}
              className="bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl cursor-pointer"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Quotation Details Dialog */}
      <Dialog open={quoteOpen} onOpenChange={setQuoteOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-xl">
          <DialogHeader>
            <DialogTitle>Quotation Sheet: {selectedQuotation?.quotationNumber}</DialogTitle>
            <DialogDescription className="text-slate-450 flex items-center justify-between mt-1">
              <span>Submitted Date: {selectedQuotation && new Date(selectedQuotation.createdAt).toLocaleString()}</span>
              {selectedQuotation && getQuotationStatusBadge(selectedQuotation.status)}
            </DialogDescription>
          </DialogHeader>

          {selectedQuotation && (
            <div className="space-y-4 py-1">
              <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
                <Table>
                  <TableHeader className="border-slate-800 bg-slate-950/60 hover:bg-transparent">
                    <TableRow className="border-slate-800">
                      <TableHead className="text-slate-450 text-xs">Formulation</TableHead>
                      <TableHead className="text-slate-450 text-xs text-right">Quantity</TableHead>
                      <TableHead className="text-slate-455 text-xs text-right">Unit Price</TableHead>
                      <TableHead className="text-slate-455 text-xs text-right">Subtotal</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedQuotation.items.map((item) => (
                      <TableRow key={item.id} className="border-slate-800/60">
                        <TableCell className="font-semibold text-slate-200 text-xs">
                          {item.product.name}
                          <span className="block text-[9px] text-slate-500 uppercase mt-0.5">{item.product.sku}</span>
                        </TableCell>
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
                    <TableRow className="bg-slate-950/40 hover:bg-transparent">
                      <TableCell colSpan={3} className="text-right text-xs font-bold text-slate-400">Total Price Estimate:</TableCell>
                      <TableCell className="text-right text-cyan-400 font-extrabold text-sm font-mono">
                        ${Number(selectedQuotation.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            {selectedQuotation && selectedQuotation.status === "APPROVED" && (
              <Button
                onClick={() => {
                  setQuoteOpen(false);
                  handleConvertToOrder(selectedQuotation.id);
                }}
                disabled={isPending}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl cursor-pointer"
              >
                Purchase formulation
              </Button>
            )}
            <Button
              onClick={() => setQuoteOpen(false)}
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
