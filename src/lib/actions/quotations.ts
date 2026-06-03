"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { convertToBase, calculatePrice, SupportedUnit } from "@/lib/units";
import { QuotationStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";
type Decimal = Prisma.Decimal;
const Decimal = Prisma.Decimal;

export async function createQuotation(
  items: {
    productId: string;
    selectedUnit: string;
    selectedQuantity: number;
  }[]
) {
  const session = await auth();
  if (!session) {
    return { success: false, error: "Unauthorized. Please log in." };
  }

  if (items.length === 0) {
    return { success: false, error: "Cannot create an empty quotation request." };
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // 1. Fetch products
      const productIds = items.map((i) => i.productId);
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      // 2. Build quotation items (NO stock reduction)
      const quotationItemsData = [];
      let totalAmount = new Decimal(0);

      for (const item of items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new Error(`Product with ID ${item.productId} not found.`);
        }

        const baseQuantity = convertToBase(item.selectedQuantity, item.selectedUnit as SupportedUnit);
        const itemPrice = calculatePrice(product.basePrice, baseQuantity);
        totalAmount = totalAmount.add(itemPrice);

        quotationItemsData.push({
          productId: item.productId,
          quantity: baseQuantity.toNumber(),
          selectedUnit: item.selectedUnit,
          selectedQuantity: item.selectedQuantity,
          pricePerUnit: product.basePrice,
          totalPrice: itemPrice.toNumber(),
        });
      }

      // 3. Generate quotation number
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const quoteCount = await tx.quotation.count();
      const quotationNumber = `QTN-${dateStr}-${(quoteCount + 1000 + 1).toString().slice(1)}`;

      // 4. Create Quotation and Items
      const quotation = await tx.quotation.create({
        data: {
          quotationNumber,
          userId: session.user.id,
          status: "PENDING",
          totalAmount: totalAmount.toNumber(),
          items: {
            create: quotationItemsData.map((qi) => ({
              productId: qi.productId,
              quantity: qi.quantity,
              selectedUnit: qi.selectedUnit,
              selectedQuantity: qi.selectedQuantity,
              pricePerUnit: qi.pricePerUnit,
              totalPrice: qi.totalPrice,
            })),
          },
        },
      });

      return quotation;
    });

    revalidatePath("/admin/quotations");
    revalidatePath("/dashboard/history");

    return { success: true, quotation: result };
  } catch (error: any) {
    console.error("Error creating quotation:", error);
    return { success: false, error: error.message || "Failed to create quotation request." };
  }
}

export async function updateQuotationStatus(
  quotationId: string,
  status: QuotationStatus
) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Unauthorized. Admin access required.");
  }

  try {
    const updatedQuotation = await db.quotation.update({
      where: { id: quotationId },
      data: { status },
    });

    revalidatePath("/admin/quotations");
    revalidatePath("/dashboard/history");

    return { success: true, quotation: updatedQuotation };
  } catch (error: any) {
    console.error("Error updating quotation status:", error);
    return { success: false, error: error.message || "Failed to update quotation status." };
  }
}

export async function convertQuotationToOrder(quotationId: string) {
  const session = await auth();
  if (!session) {
    return { success: false, error: "Unauthorized." };
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // 1. Fetch quotation and items
      const quotation = await tx.quotation.findUnique({
        where: { id: quotationId },
        include: { items: { include: { product: true } } },
      });

      if (!quotation) {
        throw new Error("Quotation not found.");
      }

      if (quotation.status === "CONVERTED_TO_ORDER") {
        throw new Error("Quotation has already been converted.");
      }

      // 2. Validate and reserve stock for all items
      const orderItemsData = [];
      for (const item of quotation.items) {
        const product = item.product;

        const currentStock = product.stockQuantity;
        if (currentStock < item.quantity) {
          throw new Error(
            `Insufficient stock for product ${product.name}. Required: ${item.selectedQuantity} ${item.selectedUnit}, Available: ${currentStock} ${product.baseUnit}`
          );
        }

        orderItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          selectedUnit: item.selectedUnit,
          selectedQuantity: item.selectedQuantity,
          pricePerUnit: item.pricePerUnit,
          totalPrice: item.totalPrice,
        });
      }

      // 3. Generate unique order number
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const orderCount = await tx.order.count();
      const orderNumber = `ORD-${dateStr}-${(orderCount + 1000 + 1).toString().slice(1)}`;

      // 4. Create Order and items
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: quotation.userId, // Maintain the original requester
          status: "PENDING",
          totalAmount: quotation.totalAmount,
          items: {
            create: orderItemsData.map((oi) => ({
              productId: oi.productId,
              quantity: oi.quantity,
              selectedUnit: oi.selectedUnit,
              selectedQuantity: oi.selectedQuantity,
              pricePerUnit: oi.pricePerUnit,
              totalPrice: oi.totalPrice,
            })),
          },
        },
      });

      // 5. Decrement stocks and write inventory logs
      for (const oi of orderItemsData) {
        const product = await tx.product.findUnique({ where: { id: oi.productId } });
        const newStock = product!.stockQuantity - oi.quantity;

        await tx.product.update({
          where: { id: oi.productId },
          data: { stockQuantity: newStock },
        });

        await tx.inventoryTransaction.create({
          data: {
            productId: oi.productId,
            changeQuantity: -oi.quantity,
            type: "OUT",
            notes: `Converted from QTN: ${quotation.quotationNumber}`,
            userId: session.user.id,
          },
        });
      }

      // 6. Mark quotation as converted
      await tx.quotation.update({
        where: { id: quotationId },
        data: { status: "CONVERTED_TO_ORDER" },
      });

      return order;
    });

    revalidatePath("/admin/orders");
    revalidatePath("/admin/quotations");
    revalidatePath("/admin/products");
    revalidatePath("/dashboard/history");
    revalidatePath("/dashboard/products");

    return { success: true, order: result };
  } catch (error: any) {
    console.error("Error converting quotation:", error);
    return { success: false, error: error.message || "Failed to convert quotation to order." };
  }
}
