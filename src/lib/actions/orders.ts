"use server";

import { db } from "@/lib/db";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";
import { convertToBase, calculatePrice, SupportedUnit } from "@/lib/units";
import { OrderStatus } from "@prisma/client";
import { Prisma } from "@prisma/client";
type Decimal = Prisma.Decimal;
const Decimal = Prisma.Decimal;

export async function createOrder(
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
    return { success: false, error: "Cannot create an empty order." };
  }

  try {
    const result = await db.$transaction(async (tx) => {
      // 1. Fetch all products to validate stock and prices
      const productIds = items.map((i) => i.productId);
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      // 2. Validate details and prepare items
      const orderItemsData = [];
      let totalOrderAmount = new Decimal(0);

      for (const item of items) {
        const product = productMap.get(item.productId);
        if (!product) {
          throw new Error(`Product with ID ${item.productId} not found.`);
        }

        // Convert user quantity to base quantity
        const baseQuantity = convertToBase(item.selectedQuantity, item.selectedUnit as SupportedUnit);
        
        // Validate stock
        const currentStock = product.stockQuantity;
        if (currentStock < baseQuantity.toNumber()) {
          throw new Error(
            `Insufficient stock for ${product.name}. Required: ${item.selectedQuantity} ${item.selectedUnit}, Available: ${currentStock} ${product.baseUnit}`
          );
        }

        // Calculate item total price
        const itemPrice = calculatePrice(product.basePrice, baseQuantity);
        totalOrderAmount = totalOrderAmount.add(itemPrice);

        orderItemsData.push({
          productId: item.productId,
          quantity: baseQuantity,
          selectedUnit: item.selectedUnit,
          selectedQuantity: item.selectedQuantity,
          pricePerUnit: product.basePrice,
          totalPrice: itemPrice.toNumber(),
        });
      }

      // 3. Generate a unique order number
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const orderCount = await tx.order.count();
      const orderNumber = `ORD-${dateStr}-${(orderCount + 1000 + 1).toString().slice(1)}`;

      // 4. Create Order and OrderItems
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId: session.user.id,
          status: "PENDING",
          totalAmount: totalOrderAmount.toNumber(),
          items: {
            create: orderItemsData.map((oi) => ({
              productId: oi.productId,
              quantity: oi.quantity.toNumber(),
              selectedUnit: oi.selectedUnit,
              selectedQuantity: oi.selectedQuantity,
              pricePerUnit: oi.pricePerUnit,
              totalPrice: oi.totalPrice,
            })),
          },
        },
      });

      // 5. Decrement stock and log transactions
      for (const oi of orderItemsData) {
        const product = productMap.get(oi.productId)!;
        const newStock = product.stockQuantity - oi.quantity.toNumber();

        await tx.product.update({
          where: { id: oi.productId },
          data: { stockQuantity: newStock },
        });

        await tx.inventoryTransaction.create({
          data: {
            productId: oi.productId,
            changeQuantity: -oi.quantity.toNumber(),
            type: "OUT",
            notes: `Order creation: ${orderNumber}`,
            userId: session.user.id,
          },
        });
      }

      return order;
    });

    revalidatePath("/admin/orders");
    revalidatePath("/admin/products");
    revalidatePath("/dashboard/history");
    revalidatePath("/dashboard/products");

    return { success: true, order: result };
  } catch (error: any) {
    console.error("Error creating order:", error);
    return { success: false, error: error.message || "Failed to create order." };
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const session = await auth();
  if (!session || session.user?.role !== "ADMIN") {
    throw new Error("Unauthorized. Admin access required.");
  }

  try {
    const result = await db.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: { include: { product: true } } },
      });

      if (!order) {
        throw new Error("Order not found.");
      }

      // If transition is to REJECTED from PENDING or APPROVED, return stock
      if (status === "REJECTED" && order.status !== "REJECTED") {
        for (const item of order.items) {
          const product = item.product;
          const returnedStock = product.stockQuantity + item.quantity;

          await tx.product.update({
            where: { id: product.id },
            data: { stockQuantity: returnedStock },
          });

          await tx.inventoryTransaction.create({
            data: {
              productId: product.id,
              changeQuantity: item.quantity,
              type: "IN",
              notes: `Order rejected: ${order.orderNumber}. Stock returned.`,
              userId: session.user.id,
            },
          });
        }
      }

      // If transition is FROM rejected back to something else (rare, but handle stock reserve)
      if (order.status === "REJECTED" && status !== "REJECTED") {
        for (const item of order.items) {
          const product = item.product;
          const newStock = product.stockQuantity - item.quantity;

          if (newStock < 0) {
            throw new Error(`Cannot restore order. Insufficient stock for ${product.name}.`);
          }

          await tx.product.update({
            where: { id: product.id },
            data: { stockQuantity: newStock },
          });

          await tx.inventoryTransaction.create({
            data: {
              productId: product.id,
              changeQuantity: -item.quantity,
              type: "OUT",
              notes: `Order restored to ${status}: ${order.orderNumber}. Stock re-reserved.`,
              userId: session.user.id,
            },
          });
        }
      }

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: { status },
      });

      return updatedOrder;
    });

    revalidatePath("/admin/orders");
    revalidatePath("/admin/products");
    revalidatePath("/dashboard/history");
    revalidatePath("/dashboard/products");

    return { success: true, order: result };
  } catch (error: any) {
    console.error("Error updating order status:", error);
    return { success: false, error: error.message || "Failed to update order status." };
  }
}
