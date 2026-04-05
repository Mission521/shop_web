import { randomUUID } from "node:crypto";
import type {
  OrderStatus,
  ProductCondition,
  ProductStatus,
  UserRole
} from "../config.js";

export type User = {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  creditScore: number;
};

export type Product = {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  price: number;
  categoryId: string;
  categoryName: string;
  subcategoryName: string;
  condition: ProductCondition;
  status: ProductStatus;
  images: string[];
  favoritesCount: number;
  views: number;
  soldCount: number;
  createdAt: string;
  updatedAt: string;
  editHistory: Array<{ updatedAt: string; snapshot: Record<string, unknown> }>;
};

export type CartItem = {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
};

export type Order = {
  id: string;
  buyerId: string;
  sellerId: string;
  status: OrderStatus;
  totalAmount: number;
  shippingCompany?: string;
  trackingNumber?: string;
  encryptedPayRef?: string;
  createdAt: string;
  items: Array<{
    productId: string;
    quantity: number;
    unitPrice: number;
  }>;
};

export type Conversation = {
  id: string;
  buyerId: string;
  sellerId: string;
  productId?: string;
  updatedAt: string;
};

export type Message = {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
};

export type Notification = {
  id: string;
  userId: string;
  type: "CHAT" | "ORDER" | "SYSTEM";
  title: string;
  content: string;
  createdAt: string;
  isRead: boolean;
};

export const categories = [
  {
    id: "electronics",
    name: "数码家电",
    children: [
      { id: "phones", name: "手机" },
      { id: "computers", name: "电脑" }
    ]
  },
  {
    id: "fashion",
    name: "服饰鞋包",
    children: [
      { id: "bags", name: "包袋" },
      { id: "shoes", name: "鞋靴" }
    ]
  }
];

export const db = {
  users: [] as User[],
  products: [] as Product[],
  favorites: [] as Array<{ userId: string; productId: string }>,
  carts: [] as CartItem[],
  orders: [] as Order[],
  conversations: [] as Conversation[],
  messages: [] as Message[],
  notifications: [] as Notification[],
  refreshTokens: [] as Array<{ token: string; userId: string; expiresAt: number }>
};

export const createId = () => randomUUID();
