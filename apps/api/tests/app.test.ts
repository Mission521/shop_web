import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";

let app: Awaited<ReturnType<typeof buildApp>>["app"];

beforeAll(async () => {
  const built = await buildApp();
  app = built.app;
});

describe("api core flows", () => {
  it("registers and logs in a buyer", async () => {
    const register = await request(app).post("/api/auth/register").send({
      username: "buyer-case",
      email: "buyer-case@example.com",
      password: "Password123",
      role: "BUYER"
    });
    expect(register.status).toBe(201);

    const login = await request(app).post("/api/auth/login").send({
      email: "buyer-case@example.com",
      password: "Password123"
    });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeTruthy();
  });

  it("lets a seller publish a product", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/security/csrf-token");
    const sellerLogin = await agent.post("/api/auth/login").send({
      email: "seller@example.com",
      password: "Password123"
    });

    const response = await agent
      .post("/api/products")
      .set("Authorization", `Bearer ${sellerLogin.body.accessToken}`)
      .set("x-csrf-token", csrf.body.csrfToken)
      .send({
        title: "任天堂 Switch OLED",
        description: "国行带盒，全套配件，机器运行正常。",
        price: 1688,
        categoryId: "electronics",
        categoryName: "数码家电",
        subcategoryName: "游戏设备",
        condition: "GOOD",
        images: ["data:image/png;base64,dGVzdA=="],
        status: "LISTED"
      });

    expect(response.status).toBe(201);
    expect(response.body.item.title).toBe("任天堂 Switch OLED");
  });

  it("lets a buyer create an order", async () => {
    const agent = request.agent(app);
    const csrf = await agent.get("/api/security/csrf-token");
    const buyerLogin = await agent.post("/api/auth/login").send({
      email: "buyer@example.com",
      password: "Password123"
    });

    await agent
      .post("/api/cart")
      .set("Authorization", `Bearer ${buyerLogin.body.accessToken}`)
      .set("x-csrf-token", csrf.body.csrfToken)
      .send({
        productId: "product-1",
        quantity: 1
      });

    const order = await agent
      .post("/api/orders")
      .set("Authorization", `Bearer ${buyerLogin.body.accessToken}`)
      .set("x-csrf-token", csrf.body.csrfToken)
      .send({
        productIds: ["product-1"],
        paymentMethod: "ALIPAY",
        paymentReference: "202604050001"
      });

    expect(order.status).toBe(201);
    expect(order.body.status).toBe("PENDING_PAYMENT");
    expect(order.body.totalAmount).toBeGreaterThan(0);
  });
});
