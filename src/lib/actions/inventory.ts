"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

export async function adjustStock(
  productId: string,
  changeQuantity: number,
  notes: string
) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Unauthorized. Admin access required.");
  }

  try {
    const product = await db.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      return { success: false, error: "Product not found." };
    }

    const currentStock = product.stockQuantity;
    const newStock = currentStock + changeQuantity;

    if (newStock < 0) {
      return { success: false, error: "Stock cannot fall below zero." };
    }

    // Perform transaction and update in a Prisma transaction
    const result = await db.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          stockQuantity: newStock,
        },
      });

      const transaction = await tx.inventoryTransaction.create({
        data: {
          productId,
          changeQuantity: changeQuantity,
          type: "ADJUSTMENT",
          notes,
          userId: session.user?.id,
        },
      });

      return { updatedProduct, transaction };
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/dashboard/products");

    return { success: true, product: result.updatedProduct };
  } catch (error: any) {
    console.error("Error adjusting stock:", error);
    return { success: false, error: error.message || "Failed to adjust stock." };
  }
}

export async function getInventoryHistory() {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  try {
    const history = await db.inventoryTransaction.findMany({
      include: {
        product: true,
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return { success: true, history };
  } catch (error: any) {
    console.error("Error fetching inventory history:", error);
    return { success: false, error: "Failed to fetch inventory history." };
  }
}
