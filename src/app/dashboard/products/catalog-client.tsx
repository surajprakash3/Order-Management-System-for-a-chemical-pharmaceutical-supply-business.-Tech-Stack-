"use client";

import React, { useState } from "react";
import { createOrder } from "@/lib/actions/orders";
import { createQuotation } from "@/lib/actions/quotations";
import { 
  UNITS, 
  SupportedUnit, 
  getAvailableUnits, 
  isCompatibleUnit, 
  convertToBase, 
  calculatePrice,
  formatQuantity
} from "@/lib/units";
import { Product } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ShoppingCart, Info, Loader2, Beaker, Plus, Minus, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import confetti from "canvas-confetti";

interface CatalogClientProps {
  products: Product[];
}

interface CartItem {
  product: Product;
  selectedUnit: SupportedUnit;
  selectedQuantity: number;
  baseQuantity: number; // Converted quantity
  totalPrice: number;
}

export default function CatalogClient({ products }: CatalogClientProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isPending, setIsPending] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);

  // Per-item input states, mapped by productId
  const [qtyInputs, setQtyInputs] = useState<Record<string, string>>({});
  const [unitInputs, setUnitInputs] = useState<Record<string, SupportedUnit>>({});

  // Filtered Products
  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getQuantityInput = (productId: string) => qtyInputs[productId] || "";
  
  const getUnitInput = (product: Product) => {
    return unitInputs[product.id] || (product.baseUnit as SupportedUnit);
  };

  const handleQtyChange = (productId: string, val: string) => {
    setQtyInputs({ ...qtyInputs, [productId]: val });
  };

  const handleUnitChange = (productId: string, unit: SupportedUnit) => {
    setUnitInputs({ ...unitInputs, [productId]: unit });
  };

  const handleAddToCart = (product: Product) => {
    const qtyStr = getQuantityInput(product.id);
    const qty = parseFloat(qtyStr);
    
    if (isNaN(qty) || qty <= 0) {
      toast.error("Please enter a valid positive quantity.");
      return;
    }

    const unit = getUnitInput(product);
    
    // Safety check: is unit compatible?
    if (!isCompatibleUnit(product.baseUnit, unit)) {
      toast.error(`Incompatible unit ${unit} for product base unit ${product.baseUnit}`);
      return;
    }

    // Convert quantity to base unit
    const baseQtyDecimal = convertToBase(qty, unit);
    const baseQty = baseQtyDecimal.toNumber();
    
    // Check if stock is sufficient
    const currentStock = Number(product.stockQuantity);
    if (currentStock < baseQty) {
      toast.warning(
        `Insufficient stock! Requesting: ${qty} ${unit} (= ${baseQty} ${product.baseUnit}), Available: ${currentStock} ${product.baseUnit}`
      );
      return;
    }

    // Calculate total item price
    const itemPriceDecimal = calculatePrice(product.basePrice, baseQtyDecimal);
    const itemPrice = itemPriceDecimal.toNumber();

    // Check if already in cart
    const existingIndex = cart.findIndex(
      (item) => item.product.id === product.id && item.selectedUnit === unit
    );

    if (existingIndex > -1) {
      const updatedCart = [...cart];
      const currentItem = updatedCart[existingIndex];
      const newQty = currentItem.selectedQuantity + qty;
      const newBaseQtyDecimal = convertToBase(newQty, unit);
      
      if (Number(product.stockQuantity) < newBaseQtyDecimal.toNumber()) {
        toast.error(`Cannot add. Combined quantity exceeds available stock.`);
        return;
      }

      currentItem.selectedQuantity = newQty;
      currentItem.baseQuantity = newBaseQtyDecimal.toNumber();
      currentItem.totalPrice = calculatePrice(product.basePrice, newBaseQtyDecimal).toNumber();
      setCart(updatedCart);
    } else {
      setCart([
        ...cart,
        {
          product,
          selectedUnit: unit,
          selectedQuantity: qty,
          baseQuantity: baseQty,
          totalPrice: itemPrice,
        },
      ]);
    }

    // Reset input
    setQtyInputs({ ...qtyInputs, [product.id]: "" });
    toast.success(`Added ${qty} ${unit} of ${product.name} to cart.`);
  };

  const handleRemoveFromCart = (index: number) => {
    const updatedCart = [...cart];
    updatedCart.splice(index, 1);
    setCart(updatedCart);
  };

  const totalCartAmount = cart.reduce((sum, item) => sum + item.totalPrice, 0);

  const handleSubmitOrder = async () => {
    if (cart.length === 0) return;

    setIsPending(true);
    const items = cart.map((i) => ({
      productId: i.product.id,
      selectedUnit: i.selectedUnit,
      selectedQuantity: i.selectedQuantity,
    }));

    const result = await createOrder(items);
    setIsPending(false);

    if (result.success) {
      toast.success("Direct Order submitted successfully!");
      setCart([]);
      setCartOpen(false);
      
      // Trigger canvas confetti for premium wow-factor!
      confetti({
        particleCount: 150,
        spread: 80,
        origin: { y: 0.6 },
      });
    } else {
      toast.error(result.error || "Failed to submit order.");
    }
  };

  const handleSubmitQuotation = async () => {
    if (cart.length === 0) return;

    setIsPending(true);
    const items = cart.map((i) => ({
      productId: i.product.id,
      selectedUnit: i.selectedUnit,
      selectedQuantity: i.selectedQuantity,
    }));

    const result = await createQuotation(items);
    setIsPending(false);

    if (result.success) {
      toast.success("Quotation request submitted successfully!");
      setCart([]);
      setCartOpen(false);
      confetti({
        particleCount: 100,
        spread: 60,
        origin: { y: 0.6 },
      });
    } else {
      toast.error(result.error || "Failed to request quotation.");
    }
  };

  // Preview helper for real-time calculations
  const renderPricePreview = (product: Product) => {
    const qtyStr = getQuantityInput(product.id);
    const qty = parseFloat(qtyStr);
    if (isNaN(qty) || qty <= 0) return null;

    const unit = getUnitInput(product);
    const baseQty = convertToBase(qty, unit);
    const price = calculatePrice(product.basePrice, baseQty).toNumber();

    return (
      <div className="mt-1 text-[10px] text-cyan-400 font-medium flex items-center gap-1.5 animate-fade-in">
        <Info className="w-3 h-3 text-cyan-500 shrink-0" />
        <span>
          Conv: {baseQty.toString()} {product.baseUnit} • Est. Price: ${price.toFixed(2)}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Formulations Registry</h1>
          <p className="text-sm text-slate-400 mt-1">Browse formulations, perform unit conversions, and build orders.</p>
        </div>

        {/* View Cart trigger sheet */}
        <Sheet open={cartOpen} onOpenChange={setCartOpen}>
          <SheetTrigger
            render={
              <Button className="relative bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold flex items-center gap-2 cursor-pointer rounded-xl" />
            }
          >
            <ShoppingCart className="w-4 h-4" /> Formulations Cart
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-[10px] font-bold h-5 w-5 rounded-full flex items-center justify-center animate-bounce">
                {cart.length}
              </span>
            )}
          </SheetTrigger>
          <SheetContent className="bg-slate-900 border-slate-800 text-white w-full sm:max-w-md flex flex-col h-full">
            <SheetHeader>
              <SheetTitle className="text-white">Active cart</SheetTitle>
              <SheetDescription className="text-slate-450">
                Review formulation items and quantities before submitting.
              </SheetDescription>
            </SheetHeader>

            {/* Cart body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-20 text-slate-500 text-sm">Cart is empty. Select items below.</div>
              ) : (
                cart.map((item, index) => (
                  <div key={`${item.product.id}-${item.selectedUnit}`} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/40 border border-slate-800">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-200 truncate">{item.product.name}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {item.selectedQuantity} {item.selectedUnit} (= {formatQuantity(item.baseQuantity, item.product.baseUnit as any)})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-white font-mono">
                        ${item.totalPrice.toFixed(2)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveFromCart(index)}
                        className="h-7 w-7 text-slate-500 hover:text-rose-450 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Cart checkout footer */}
            {cart.length > 0 && (
              <div className="border-t border-slate-800 pt-4 space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-450">Est. Total Amount:</span>
                  <span className="text-cyan-400 font-extrabold text-base font-mono">
                    ${totalCartAmount.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    onClick={handleSubmitQuotation}
                    disabled={isPending}
                    variant="outline"
                    className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs rounded-xl font-semibold cursor-pointer"
                  >
                    {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Request Quote"}
                  </Button>
                  <Button
                    onClick={handleSubmitOrder}
                    disabled={isPending}
                    className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    {isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Direct Order"}
                  </Button>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </div>

      {/* Filter and Search Bar */}
      <div className="relative w-full">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
        <Input
          placeholder="Filter formulations by name, SKU, or category..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10 bg-slate-900/40 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500 focus:ring-cyan-500 w-full"
        />
      </div>

      {/* Product Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProducts.map((product) => {
          const availableUnits = getAvailableUnits(product.baseUnit as SupportedUnit);
          const currentUnit = getUnitInput(product);
          const stock = Number(product.stockQuantity);
          const isOutOfStock = stock <= 0;

          return (
            <Card key={product.id} className="border-slate-800 bg-slate-900/40 backdrop-blur-md hover:border-slate-700 transition-all flex flex-col justify-between overflow-hidden group">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <Badge className="bg-cyan-500/10 text-cyan-400 border border-cyan-500/25 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    {product.category}
                  </Badge>
                  <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">{product.sku}</span>
                </div>
                <CardTitle className="text-white text-base font-bold mt-2 truncate">{product.name}</CardTitle>
                <CardDescription className="text-xs text-slate-450 line-clamp-2 mt-1">
                  {product.description || "No formulation details registered."}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4 pb-4">
                {/* Stats Panel */}
                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-950/40 p-2.5 rounded-xl border border-slate-850">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Available Stock</span>
                    <p className={`font-bold mt-0.5 ${isOutOfStock ? "text-rose-400" : "text-slate-200"}`}>
                      {formatQuantity(product.stockQuantity, product.baseUnit as any)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold">Base Price</span>
                    <p className="font-bold text-slate-200 mt-0.5 font-mono">
                      ${Number(product.basePrice).toFixed(4)} / {product.baseUnit}
                    </p>
                  </div>
                </div>

                {/* Entry fields */}
                {!isOutOfStock && (
                  <div className="space-y-2">
                    <Label className="text-[10px] text-slate-400 font-semibold uppercase">Add formulation qty</Label>
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        step="any"
                        placeholder="Quantity..."
                        value={getQuantityInput(product.id)}
                        onChange={(e) => handleQtyChange(product.id, e.target.value)}
                        className="bg-slate-950 border-slate-800 text-xs w-full"
                      />
                      
                      <Select
                        value={currentUnit}
                        onValueChange={(val) => handleUnitChange(product.id, val as SupportedUnit)}
                      >
                        <SelectTrigger className="bg-slate-950 border-slate-800 text-xs w-[85px] shrink-0 font-mono">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-950 border-slate-800 text-white font-mono">
                          {availableUnits.map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Live Pricing Preview */}
                    {renderPricePreview(product)}
                  </div>
                )}
              </CardContent>

              <CardFooter className="pt-2 border-t border-slate-800/40 bg-slate-950/15">
                {isOutOfStock ? (
                  <Button disabled className="w-full bg-slate-800 text-slate-500 font-semibold text-xs rounded-xl">
                    Out of Stock
                  </Button>
                ) : (
                  <Button
                    onClick={() => handleAddToCart(product)}
                    className="w-full bg-slate-900 border border-slate-800 text-cyan-400 group-hover:bg-cyan-500 group-hover:text-white transition-all text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    <Plus className="w-4 h-4 mr-1 shrink-0" /> Add to Checkout
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
