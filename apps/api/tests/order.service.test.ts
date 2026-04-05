import { describe, expect, it } from "vitest";
import { createOrderFromCart, nextOrderStatus } from "../src/services/order.service.js";

describe("order.service", () => {
  it("creates order totals from cart items", () => {
    const order = createOrderFromCart({
      buyerId: "buyer-1",
      sellerId: "seller-1",
      paymentReference: "ALIPAY:123456",
      quantities: {
        "product-1": 2
      },
      products: [
        {
          id: "product-1",
          sellerId: "seller-1",
          title: "item",
          description: "item description",
          price: 99,
          categoryId: "electronics",
          categoryName: "数码家电",
          subcategoryName: "手机",
          condition: "GOOD",
          status: "LISTED",
          images: [],
          favoritesCount: 0,
          views: 0,
          soldCount: 0,
          createdAt: "",
          updatedAt: "",
          editHistory: []
        }
      ]
    });

    expect(order.totalAmount).toBe(198);
    expect(order.status).toBe("PENDING_PAYMENT");
    expect(order.encryptedPayRef).toBeTruthy();
  });

  it("allows only valid status transitions", () => {
    expect(nextOrderStatus("PENDING_PAYMENT", "pay")).toBe("PAID");
    expect(() => nextOrderStatus("COMPLETED", "cancel")).toThrowError();
  });
});
