import { encryptPaymentReference } from "../lib/auth.js";
import type { Order, Product } from "../data/store.js";

export const createOrderFromCart = (input: {
  buyerId: string;
  sellerId: string;
  products: Product[];
  quantities: Record<string, number>;
  paymentReference: string;
}): Order => {
  const items = input.products.map((product) => ({
    productId: product.id,
    quantity: input.quantities[product.id] || 1,
    unitPrice: product.price
  }));
  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  return {
    id: `order-${Date.now()}`,
    buyerId: input.buyerId,
    sellerId: input.sellerId,
    status: "PENDING_PAYMENT",
    totalAmount,
    encryptedPayRef: encryptPaymentReference(input.paymentReference),
    createdAt: new Date().toISOString(),
    items
  };
};

export const nextOrderStatus = (current: Order["status"], action: "pay" | "ship" | "complete" | "cancel") => {
  const transitions: Record<
    Order["status"],
    Partial<Record<"pay" | "ship" | "complete" | "cancel", Order["status"]>>
  > = {
    PENDING_PAYMENT: {
      pay: "PAID",
      cancel: "CANCELLED"
    },
    PAID: {
      ship: "SHIPPED",
      cancel: "CANCELLED"
    },
    SHIPPED: {
      complete: "COMPLETED"
    },
    COMPLETED: {},
    CANCELLED: {}
  };

  const next = transitions[current][action];
  if (!next) {
    throw new Error(`Invalid order transition: ${current} -> ${action}`);
  }
  return next;
};
