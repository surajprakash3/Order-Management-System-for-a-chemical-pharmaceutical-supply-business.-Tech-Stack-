"use client";

import React, { useState } from "react";
import { createProduct, updateProduct, deleteProduct } from "@/lib/actions/products";
import { formatQuantity } from "@/lib/units";
import { Product, BaseUnit } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Plus, Edit, Trash2, Loader2, Beaker, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";

interface ProductsClientProps {
  initialProducts: Product[];
}

export default function ProductsClient({ initialProducts }: ProductsClientProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [isPending, setIsPending] = useState(false);

  // Modals status
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Form states
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  
  // Add Form Data
  const [addName, setAddName] = useState("");
  const [addSku, setAddSku] = useState("");
  const [addDescription, setAddDescription] = useState("");
  const [addCategory, setAddCategory] = useState("");
  const [addBaseUnit, setAddBaseUnit] = useState<BaseUnit>("g");
  const [addStockQuantity, setAddStockQuantity] = useState("0");
  const [addBasePrice, setAddBasePrice] = useState("0.0");

  // Edit Form Data
  const [editName, setEditName] = useState("");
  const [editSku, setEditSku] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editBasePrice, setEditBasePrice] = useState("0.0");

  // Categories list
  const categories = Array.from(new Set(initialProducts.map((p) => p.category)));

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = categoryFilter === "ALL" || p.category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName || !addSku || !addCategory) {
      toast.error("Please fill in name, SKU, and category.");
      return;
    }

    setIsPending(true);
    const result = await createProduct({
      name: addName,
      sku: addSku,
      description: addDescription,
      category: addCategory,
      baseUnit: addBaseUnit,
      stockQuantity: parseFloat(addStockQuantity) || 0,
      basePrice: parseFloat(addBasePrice) || 0,
    });
    setIsPending(false);

    if (result.success && result.product) {
      toast.success("Product created successfully!");
      setProducts([result.product as Product, ...products]);
      setAddOpen(false);
      // Reset
      setAddName("");
      setAddSku("");
      setAddDescription("");
      setAddCategory("");
      setAddStockQuantity("0");
      setAddBasePrice("0.0");
    } else {
      toast.error(result.error || "Failed to create product.");
    }
  };

  const handleEditClick = (product: Product) => {
    setSelectedProduct(product);
    setEditName(product.name);
    setEditSku(product.sku);
    setEditDescription(product.description || "");
    setEditCategory(product.category);
    setEditBasePrice(product.basePrice.toString());
    setEditOpen(true);
  };

  const handleEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    setIsPending(true);
    const result = await updateProduct(selectedProduct.id, {
      name: editName,
      sku: editSku,
      description: editDescription,
      category: editCategory,
      basePrice: parseFloat(editBasePrice) || 0,
    });
    setIsPending(false);

    if (result.success && result.product) {
      toast.success("Product updated successfully!");
      setProducts(
        products.map((p) => (p.id === selectedProduct.id ? (result.product as Product) : p))
      );
      setEditOpen(false);
    } else {
      toast.error(result.error || "Failed to update product.");
    }
  };

  const handleDeleteClick = (product: Product) => {
    setSelectedProduct(product);
    setDeleteOpen(true);
  };

  const handleDeleteProduct = async () => {
    if (!selectedProduct) return;

    setIsPending(true);
    const result = await deleteProduct(selectedProduct.id);
    setIsPending(false);

    if (result.success) {
      toast.success("Product deleted successfully!");
      setProducts(products.filter((p) => p.id !== selectedProduct.id));
      setDeleteOpen(false);
    } else {
      toast.error(result.error || "Failed to delete product.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Title Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Product Catalog Management</h1>
          <p className="text-sm text-slate-400 mt-1">
            Create, modify, and monitor chemical/pharmaceutical formulations.
          </p>
        </div>

        {/* Dialog to Add Product */}
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger
            render={
              <Button className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-semibold flex items-center gap-2 cursor-pointer rounded-xl" />
            }
          >
            <Plus className="w-4 h-4" /> Add Formulation
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Formulation</DialogTitle>
              <DialogDescription className="text-slate-450">
                Register a new chemical formulation or pharmaceutical item in the registry.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddProduct} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="add-name">Product Name</Label>
                  <Input
                    id="add-name"
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    placeholder="E.g., Acetone"
                    className="bg-slate-950 border-slate-800 text-xs"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-sku">SKU Code</Label>
                  <Input
                    id="add-sku"
                    value={addSku}
                    onChange={(e) => setAddSku(e.target.value)}
                    placeholder="E.g., ACT-99-1L"
                    className="bg-slate-950 border-slate-800 text-xs uppercase"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="add-category">Category</Label>
                  <Input
                    id="add-category"
                    value={addCategory}
                    onChange={(e) => setAddCategory(e.target.value)}
                    placeholder="E.g., Solvents"
                    className="bg-slate-950 border-slate-800 text-xs"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-baseunit">Base Storage Unit</Label>
                  <Select
                    value={addBaseUnit}
                    onValueChange={(val) => setAddBaseUnit((val || "g") as BaseUnit)}
                  >
                    <SelectTrigger className="bg-slate-950 border-slate-800 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-950 border-slate-800 text-white">
                      <SelectItem value="g">Grams (g)</SelectItem>
                      <SelectItem value="mL">Milliliters (mL)</SelectItem>
                      <SelectItem value="item">Items (item)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="add-stock">Initial Stock Quantity</Label>
                  <Input
                    id="add-stock"
                    type="number"
                    step="any"
                    value={addStockQuantity}
                    onChange={(e) => setAddStockQuantity(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="add-price">Price per Base Unit ($)</Label>
                  <Input
                    id="add-price"
                    type="number"
                    step="0.00000001"
                    value={addBasePrice}
                    onChange={(e) => setAddBasePrice(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-description">Formula Description</Label>
                <Input
                  id="add-description"
                  value={addDescription}
                  onChange={(e) => setAddDescription(e.target.value)}
                  placeholder="Formulation details, safety grade, concentration, etc."
                  className="bg-slate-950 border-slate-800 text-xs"
                />
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddOpen(false)}
                  className="border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isPending}
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold"
                >
                  {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
          <Input
            placeholder="Search by name, SKU, or category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-slate-900/40 border-slate-800 text-white placeholder-slate-500 focus:border-cyan-500 focus:ring-cyan-500 w-full"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Label className="text-slate-400 text-xs shrink-0">Category:</Label>
          <Select value={categoryFilter} onValueChange={(val) => setCategoryFilter(val || "ALL")}>
            <SelectTrigger className="bg-slate-900/40 border-slate-800 text-xs w-full sm:w-[160px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent className="bg-slate-900 border-slate-800 text-white">
              <SelectItem value="ALL">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Products Table Card */}
      <Card className="border-slate-800 bg-slate-900/30 backdrop-blur-md">
        <CardContent className="p-0">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <Beaker className="w-8 h-8 mx-auto mb-2 text-slate-600 animate-bounce" />
              No products found matching filters.
            </div>
          ) : (
            <Table>
              <TableHeader className="border-slate-850 hover:bg-transparent">
                <TableRow className="border-slate-850">
                  <TableHead className="text-slate-450">Product Name</TableHead>
                  <TableHead className="text-slate-450">SKU Code</TableHead>
                  <TableHead className="text-slate-450">Category</TableHead>
                  <TableHead className="text-slate-450">Storage Unit</TableHead>
                  <TableHead className="text-slate-450">Stock Quantity</TableHead>
                  <TableHead className="text-slate-450">Base Price</TableHead>
                  <TableHead className="text-slate-450 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredProducts.map((prod) => (
                  <TableRow key={prod.id} className="border-slate-850 hover:bg-slate-900/20">
                    <TableCell className="font-semibold text-slate-200 text-xs">
                      {prod.name}
                      {prod.description && (
                        <span className="block text-[10px] text-slate-500 font-normal mt-0.5 max-w-xs truncate">
                          {prod.description}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-slate-400 text-xs uppercase">{prod.sku}</TableCell>
                    <TableCell className="text-slate-300 text-xs">{prod.category}</TableCell>
                    <TableCell className="text-slate-400 font-mono text-xs">{prod.baseUnit}</TableCell>
                    <TableCell className="text-slate-200 font-bold text-xs">
                      {formatQuantity(prod.stockQuantity, prod.baseUnit as any)}
                    </TableCell>
                    <TableCell className="text-slate-300 text-xs font-mono">
                      ${Number(prod.basePrice).toFixed(4)} / {prod.baseUnit}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditClick(prod)}
                          className="h-7 w-7 text-slate-400 hover:text-cyan-400 hover:bg-slate-850 rounded-lg cursor-pointer"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteClick(prod)}
                          className="h-7 w-7 text-slate-400 hover:text-rose-450 hover:bg-slate-850 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Formulation</DialogTitle>
            <DialogDescription className="text-slate-450">
              Modify details for product SKU: <span className="text-cyan-400 font-mono">{editSku}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditProduct} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Product Name</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="bg-slate-950 border-slate-800 text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="edit-category">Category</Label>
                <Input
                  id="edit-category"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-xs"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-price">Price per Base Unit ($)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  step="0.00000001"
                  value={editBasePrice}
                  onChange={(e) => setEditBasePrice(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-xs"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-description">Formula Description</Label>
              <Input
                id="edit-description"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                className="bg-slate-950 border-slate-800 text-xs"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
                className="border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold"
              >
                {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>Confirm Formulation Deletion</DialogTitle>
            <DialogDescription className="text-slate-450">
              Are you sure you want to delete <span className="font-semibold text-white">{selectedProduct?.name}</span>? This action is permanent and will delete related records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="pt-2">
            <Button
              variant="outline"
              onClick={() => setDeleteOpen(false)}
              className="border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteProduct}
              disabled={isPending}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
            >
              {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
