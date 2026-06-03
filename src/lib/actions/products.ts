"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { BaseUnit } from "@prisma/client";

async function checkAdmin() {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Unauthorized. Admin access required.");
  }
  return session;
}

export async function createProduct(formData: {
  name: string;
  sku: string;
  description: string;
  category: string;
  baseUnit: BaseUnit;
  stockQuantity: number;
  basePrice: number;
}) {
  await checkAdmin();

  try {
    const product = await db.product.create({
      data: {
        name: formData.name,
        sku: formData.sku.toUpperCase(),
        description: formData.description,
        category: formData.category,
        baseUnit: formData.baseUnit,
        stockQuantity: formData.stockQuantity,
        basePrice: formData.basePrice,
      },
    });

    // Also create initial inventory transaction
    await db.inventoryTransaction.create({
      data: {
        productId: product.id,
        changeQuantity: formData.stockQuantity,
        type: "IN",
        notes: "Product initialization",
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/dashboard/products");
    return { success: true, product };
  } catch (error: any) {
    console.error("Error creating product:", error);
    if (error.code === "P2002") {
      return { success: false, error: "A product with this SKU already exists." };
    }
    return { success: false, error: error.message || "Failed to create product." };
  }
}

export async function updateProduct(
  id: string,
  formData: {
    name: string;
    sku: string;
    description: string;
    category: string;
    basePrice: number;
  }
) {
  await checkAdmin();

  try {
    const product = await db.product.update({
      where: { id },
      data: {
        name: formData.name,
        sku: formData.sku.toUpperCase(),
        description: formData.description,
        category: formData.category,
        basePrice: formData.basePrice,
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/dashboard/products");
    return { success: true, product };
  } catch (error: any) {
    console.error("Error updating product:", error);
    if (error.code === "P2002") {
      return { success: false, error: "A product with this SKU already exists." };
    }
    return { success: false, error: error.message || "Failed to update product." };
  }
}

export async function deleteProduct(id: string) {
  await checkAdmin();

  try {
    await db.product.delete({
      where: { id },
    });

    revalidatePath("/admin/products");
    revalidatePath("/dashboard/products");
    return { success: true };
  } catch (error: any) {
    console.error("Error deleting product:", error);
    return { success: false, error: error.message || "Failed to delete product." };
  }
}
