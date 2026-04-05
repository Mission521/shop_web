import cookieParser from "cookie-parser";
import express from "express";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { z } from "zod";
import { config } from "./config.js";
import { createId, db, categories, type Product } from "./data/store.js";
import {
  decryptPaymentReference,
  hashPassword,
  maskPhone,
  signAccessToken,
  verifyPassword
} from "./lib/auth.js";
import { detectSensitiveWords } from "./lib/moderation.js";
import {
  authGuard,
  csrfGuard,
  errorHandler,
  roleGuard,
  sanitizeBody,
  securityMiddleware
} from "./middleware.js";
import { createOrderFromCart, nextOrderStatus } from "./services/order.service.js";

const registerSchema = z.object({
  username: z.string().min(2).max(20),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["BUYER", "SELLER"]),
  phone: z.string().optional()
});

const productSchema = z.object({
  title: z.string().max(30),
  description: z.string().min(10),
  price: z.number().nonnegative(),
  categoryId: z.string(),
  categoryName: z.string(),
  subcategoryName: z.string(),
  condition: z.enum(["NEW", "LIKE_NEW", "GOOD", "FAIR"]),
  images: z.array(z.string()).min(1).max(8),
  status: z.enum(["DRAFT", "LISTED", "UNLISTED", "SOLD_OUT"]).default("DRAFT")
});

const orderStatusSchema = z.object({
  action: z.enum(["pay", "ship", "complete", "cancel"]),
  shippingCompany: z.string().optional(),
  trackingNumber: z.string().optional()
});

const cartSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive().max(99)
});

const reviewSchema = z.object({
  productId: z.string(),
  rating: z.number().min(1).max(5),
  content: z.string().min(3).max(200)
});

const messageSchema = z.object({
  conversationId: z.string(),
  receiverId: z.string(),
  content: z.string().min(1).max(500)
});

const uploadSchema = z.object({
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  sizeKb: z.number().positive(),
  dataUrl: z.string().startsWith("data:image/")
});

const seedDemoData = async () => {
  if (db.users.length > 0) {
    return;
  }

  db.users.push(
    {
      id: "buyer-demo",
      username: "buyer-demo",
      email: "buyer@example.com",
      passwordHash: await hashPassword("Password123"),
      role: "BUYER",
      creditScore: 95
    },
    {
      id: "seller-demo",
      username: "seller-demo",
      email: "seller@example.com",
      passwordHash: await hashPassword("Password123"),
      role: "SELLER",
      creditScore: 99
    }
  );

  db.products.push(
    {
      id: "product-1",
      sellerId: "seller-demo",
      title: "iPhone 13 128G",
      description: "个人自用，无拆修，电池 87%，支持当面验机。",
      price: 2899,
      categoryId: "electronics",
      categoryName: "数码家电",
      subcategoryName: "手机",
      condition: "LIKE_NEW",
      status: "LISTED",
      images: [
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=1200&auto=format&fit=crop"
      ],
      favoritesCount: 34,
      views: 428,
      soldCount: 12,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      editHistory: []
    },
    {
      id: "product-2",
      sellerId: "seller-demo",
      title: "MacBook Air M2",
      description: "轻微使用痕迹，带原装充电器，适合学生和办公。",
      price: 5680,
      categoryId: "electronics",
      categoryName: "数码家电",
      subcategoryName: "电脑",
      condition: "GOOD",
      status: "LISTED",
      images: [
        "https://images.unsplash.com/photo-1517336714739-489689fd1ca8?q=80&w=1200&auto=format&fit=crop"
      ],
      favoritesCount: 20,
      views: 190,
      soldCount: 6,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      editHistory: []
    }
  );
};

export const buildApp = async () => {
  await seedDemoData();

  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*"
    }
  });

  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use(...securityMiddleware);
  app.use(sanitizeBody);

  app.get("/api/security/csrf-token", (_req, res) => {
    const token = randomUUID();
    res.cookie("csrf-token", token, {
      httpOnly: false,
      sameSite: "lax",
      secure: false
    });
    res.json({ csrfToken: token });
  });

  app.use(csrfGuard);

  io.on("connection", (socket) => {
    socket.on("join", (userId: string) => {
      socket.join(userId);
    });

    socket.on("chat:send", (payload: { receiverId: string; message: string }) => {
      io.to(payload.receiverId).emit("chat:receive", payload);
    });

    socket.on("notification:push", (payload: { userId: string; title: string }) => {
      io.to(payload.userId).emit("notification:new", payload);
    });
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.post("/api/auth/register", async (req, res) => {
    const input = registerSchema.parse(req.body);
    if (db.users.some((user) => user.email === input.email || user.username === input.username)) {
      return res.status(409).json({ message: "User already exists" });
    }

    const user = {
      id: createId(),
      username: input.username,
      email: input.email,
      passwordHash: await hashPassword(input.password),
      role: input.role,
      creditScore: 100
    };

    db.users.push(user);
    return res.status(201).json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    const input = z.object({ email: z.string().email(), password: z.string().min(8) }).parse(req.body);
    const user = db.users.find((item) => item.email === input.email);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const matched = await verifyPassword(input.password, user.passwordHash);
    if (!matched) {
      return res.status(401).json({ message: "Wrong credentials" });
    }

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      username: user.username
    });
    const refreshToken = createId();
    db.refreshTokens.push({
      token: refreshToken,
      userId: user.id,
      expiresAt: Date.now() + config.refreshTokenDays * 24 * 60 * 60 * 1000
    });

    return res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        phone: maskPhone("13812345678"),
        creditScore: user.creditScore
      }
    });
  });

  app.post("/api/auth/refresh", (req, res) => {
    const input = z.object({ refreshToken: z.string() }).parse(req.body);
    const tokenRecord = db.refreshTokens.find((token) => token.token === input.refreshToken && token.expiresAt > Date.now());
    if (!tokenRecord) {
      return res.status(401).json({ message: "Refresh token expired" });
    }
    const user = db.users.find((item) => item.id === tokenRecord.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      username: user.username
    });
    return res.json({ accessToken });
  });

  app.get("/api/auth/oauth/:provider", (req, res) => {
    const provider = req.params.provider;
    return res.json({
      provider,
      enabled: ["wechat", "qq", "alipay"].includes(provider),
      message: "接入点已预留，填入应用凭据后可对接第三方登录。"
    });
  });

  app.get("/api/categories", (_req, res) => {
    res.json(categories);
  });

  app.post("/api/uploads/images", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const input = uploadSchema.parse(req.body);
    const compressedSizeKb = Math.max(80, Math.round(input.sizeKb * 0.62));
    return res.status(201).json({
      fileName: input.fileName,
      mimeType: input.mimeType,
      originalSizeKb: input.sizeKb,
      compressedSizeKb,
      compressionRatio: `${Math.round((1 - compressedSizeKb / input.sizeKb) * 100)}%`,
      url: input.dataUrl,
      thumbnailUrl: input.dataUrl
    });
  });

  app.get("/api/products", (req, res) => {
    const keyword = String(req.query.keyword || "").trim().toLowerCase();
    const category = String(req.query.category || "");
    const minPrice = Number(req.query.minPrice || 0);
    const maxPrice = Number(req.query.maxPrice || Number.MAX_SAFE_INTEGER);
    const sort = String(req.query.sort || "latest");

    let products = db.products.filter((product) => product.status === "LISTED");

    if (keyword) {
      products = products.filter(
        (product) =>
          product.title.toLowerCase().includes(keyword) ||
          product.description.toLowerCase().includes(keyword)
      );
    }
    if (category) {
      products = products.filter(
        (product) => product.categoryId === category || product.subcategoryName === category
      );
    }
    products = products.filter((product) => product.price >= minPrice && product.price <= maxPrice);

    const sorters: Record<string, (a: Product, b: Product) => number> = {
      priceAsc: (a, b) => a.price - b.price,
      priceDesc: (a, b) => b.price - a.price,
      latest: (a, b) => b.createdAt.localeCompare(a.createdAt),
      sales: (a, b) => b.soldCount - a.soldCount
    };

    products.sort(sorters[sort] || sorters.latest);
    res.json({
      items: products,
      suggestions: db.products
        .filter((product) => product.title.toLowerCase().includes(keyword))
        .slice(0, 5)
        .map((product) => product.title)
    });
  });

  app.get("/api/products/:id", (req, res) => {
    const product = db.products.find((item) => item.id === req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    product.views += 1;
    const seller = db.users.find((item) => item.id === product.sellerId);
    const related = db.products.filter(
      (item) =>
        item.id !== product.id &&
        item.categoryId === product.categoryId &&
        Math.abs(item.price - product.price) < 2000
    );
    return res.json({
      ...product,
      seller: seller
        ? { id: seller.id, username: seller.username, creditScore: seller.creditScore, level: "钻石卖家" }
        : null,
      related
    });
  });

  app.post("/api/products", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const input = productSchema.parse(req.body);
    const moderation = detectSensitiveWords(`${input.title} ${input.description}`);
    const user = (req as express.Request & { user?: { sub: string } }).user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const product = {
      id: createId(),
      sellerId: user.sub,
      ...input,
      favoritesCount: 0,
      views: 0,
      soldCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      editHistory: []
    };

    db.products.push(product);
    return res.status(201).json({
      item: product,
      moderation
    });
  });

  app.patch("/api/products/:id", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const product = db.products.find((item) => item.id === req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    product.editHistory.push({
      updatedAt: new Date().toISOString(),
      snapshot: { ...product }
    });
    Object.assign(product, req.body, { updatedAt: new Date().toISOString() });
    return res.json(product);
  });

  app.post("/api/products/batch", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const input = z
      .object({
        ids: z.array(z.string()).min(1),
        action: z.enum(["LISTED", "UNLISTED", "DELETE"])
      })
      .parse(req.body);

    db.products = db.products.filter((product) => {
      if (!input.ids.includes(product.id)) {
        return true;
      }
      if (input.action === "DELETE") {
        return false;
      }
      product.status = input.action;
      product.updatedAt = new Date().toISOString();
      return true;
    });

    return res.json({ success: true });
  });

  app.get("/api/seller/products", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    res.json(db.products.filter((product) => product.sellerId === user?.sub));
  });

  app.get("/api/seller/stats", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    const sellerProducts = db.products.filter((product) => product.sellerId === user?.sub);
    const sellerOrders = db.orders.filter((order) => order.sellerId === user?.sub);
    const totalSales = sellerOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalViews = sellerProducts.reduce((sum, product) => sum + product.views, 0);
    const totalFavorites = sellerProducts.reduce((sum, product) => sum + product.favoritesCount, 0);
    const totalDeals = sellerProducts.reduce((sum, product) => sum + product.soldCount, 0);
    return res.json({
      summary: { totalViews, totalFavorites, totalDeals, totalSales },
      trend: ["日", "周", "月"].map((period, index) => ({
        period,
        sales: Math.round(totalSales / (index + 1 || 1)),
        views: Math.round(totalViews / (index + 1 || 1))
      }))
    });
  });

  app.post("/api/favorites/:productId", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    const exists = db.favorites.find(
      (favorite) => favorite.userId === user?.sub && favorite.productId === req.params.productId
    );
    if (!exists && user) {
      db.favorites.push({ userId: user.sub, productId: req.params.productId });
      const product = db.products.find((item) => item.id === req.params.productId);
      if (product) {
        product.favoritesCount += 1;
      }
    }
    return res.json({ success: true });
  });

  app.get("/api/favorites", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    const ids = db.favorites.filter((favorite) => favorite.userId === user?.sub).map((favorite) => favorite.productId);
    return res.json(db.products.filter((product) => ids.includes(product.id)));
  });

  app.post("/api/cart", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const input = cartSchema.parse(req.body);
    const user = (req as express.Request & { user?: { sub: string } }).user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    const item = db.carts.find((cart) => cart.userId === user.sub && cart.productId === input.productId);
    if (item) {
      item.quantity = input.quantity;
    } else {
      db.carts.push({
        id: createId(),
        userId: user.sub,
        productId: input.productId,
        quantity: input.quantity
      });
    }
    return res.json({ success: true });
  });

  app.get("/api/cart", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    const cart = db.carts
      .filter((item) => item.userId === user?.sub)
      .map((item) => ({
        ...item,
        product: db.products.find((product) => product.id === item.productId)
      }));
    return res.json(cart);
  });

  app.delete("/api/cart/:productId", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    db.carts = db.carts.filter((item) => !(item.userId === user?.sub && item.productId === req.params.productId));
    return res.json({ success: true });
  });

  app.post("/api/orders", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const input = z
      .object({
        productIds: z.array(z.string()).min(1),
        paymentMethod: z.enum(["WECHAT_PAY", "ALIPAY", "BANK_CARD"]),
        paymentReference: z.string().min(6)
      })
      .parse(req.body);
    const user = (req as express.Request & { user?: { sub: string } }).user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    const products = db.products.filter((product) => input.productIds.includes(product.id));
    if (products.length === 0) {
      return res.status(400).json({ message: "No products selected" });
    }
    const sellerId = products[0].sellerId;
    const quantities = Object.fromEntries(
      db.carts.filter((item) => item.userId === user.sub).map((item) => [item.productId, item.quantity])
    );
    const order = createOrderFromCart({
      buyerId: user.sub,
      sellerId,
      products,
      quantities,
      paymentReference: `${input.paymentMethod}:${input.paymentReference}`
    });
    db.orders.push(order);
    db.carts = db.carts.filter((item) => !(item.userId === user.sub && input.productIds.includes(item.productId)));
    db.notifications.push({
      id: createId(),
      userId: sellerId,
      type: "ORDER",
      title: "新订单",
      content: `订单 ${order.id} 已创建`,
      createdAt: new Date().toISOString(),
      isRead: false
    });
    return res.status(201).json(order);
  });

  app.get("/api/orders", authGuard, (req, res) => {
    const user = (req as express.Request & { user?: { sub: string; role: string } }).user;
    if (user?.role === "SELLER") {
      return res.json(db.orders.filter((order) => order.sellerId === user.sub));
    }
    return res.json(db.orders.filter((order) => order.buyerId === user?.sub));
  });

  app.patch("/api/orders/:id/status", authGuard, (req, res) => {
    const input = orderStatusSchema.parse(req.body);
    const order = db.orders.find((item) => item.id === req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    order.status = nextOrderStatus(order.status, input.action);
    if (input.shippingCompany) {
      order.shippingCompany = input.shippingCompany;
    }
    if (input.trackingNumber) {
      order.trackingNumber = input.trackingNumber;
    }
    return res.json({
      ...order,
      paymentReference: order.encryptedPayRef ? decryptPaymentReference(order.encryptedPayRef) : undefined
    });
  });

  app.get("/api/orders/export", authGuard, roleGuard("SELLER", "ADMIN"), (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    const rows = db.orders
      .filter((order) => order.sellerId === user?.sub)
      .map((order) => `${order.id},${order.status},${order.totalAmount},${order.trackingNumber || ""}`);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.send(["订单号,状态,金额,运单号", ...rows].join("\n"));
  });

  app.post("/api/reviews", authGuard, roleGuard("BUYER", "ADMIN"), (req, res) => {
    const input = reviewSchema.parse(req.body);
    db.notifications.push({
      id: createId(),
      userId: "seller-demo",
      type: "SYSTEM",
      title: "新评价",
      content: `${input.productId} 收到 ${input.rating} 星评价`,
      createdAt: new Date().toISOString(),
      isRead: false
    });
    return res.status(201).json({
      id: createId(),
      ...input,
      createdAt: new Date().toISOString()
    });
  });

  app.get("/api/chat/conversations", authGuard, (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    const items = db.conversations.filter(
      (conversation) => conversation.buyerId === user?.sub || conversation.sellerId === user?.sub
    );
    return res.json(items);
  });

  app.post("/api/chat/messages", authGuard, (req, res) => {
    const input = messageSchema.parse(req.body);
    const user = (req as express.Request & { user?: { sub: string } }).user;
    if (!user) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    let conversation = db.conversations.find((item) => item.id === input.conversationId);
    if (!conversation) {
      conversation = {
        id: input.conversationId,
        buyerId: user.sub,
        sellerId: input.receiverId,
        updatedAt: new Date().toISOString()
      };
      db.conversations.push(conversation);
    }

    const message = {
      id: createId(),
      conversationId: conversation.id,
      senderId: user.sub,
      content: input.content,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    conversation.updatedAt = message.createdAt;
    db.messages.push(message);
    db.notifications.push({
      id: createId(),
      userId: input.receiverId,
      type: "CHAT",
      title: "新消息",
      content: input.content,
      createdAt: message.createdAt,
      isRead: false
    });
    io.to(input.receiverId).emit("chat:receive", message);
    return res.status(201).json(message);
  });

  app.get("/api/chat/messages", authGuard, (req, res) => {
    const conversationId = String(req.query.conversationId || "");
    const keyword = String(req.query.keyword || "");
    let items = db.messages.filter((message) => message.conversationId === conversationId);
    if (keyword) {
      items = items.filter((message) => message.content.includes(keyword));
    }
    return res.json(items);
  });

  app.patch("/api/chat/messages/:id/read", authGuard, (req, res) => {
    const message = db.messages.find((item) => item.id === req.params.id);
    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }
    message.isRead = true;
    return res.json(message);
  });

  app.get("/api/notifications", authGuard, (req, res) => {
    const user = (req as express.Request & { user?: { sub: string } }).user;
    return res.json(db.notifications.filter((item) => item.userId === user?.sub));
  });

  app.post("/api/payments/intents", authGuard, (req, res) => {
    const input = z.object({ channel: z.enum(["WECHAT_PAY", "ALIPAY", "BANK_CARD"]), amount: z.number().positive() }).parse(req.body);
    return res.json({
      channel: input.channel,
      amount: input.amount,
      gatewayStatus: "PENDING_PROVIDER_CREDENTIALS",
      message: "支付网关接入点已预留，配置真实商户参数后可切换到正式支付。"
    });
  });

  app.use(errorHandler);

  return { app, httpServer };
};
