export const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || "replace-me-in-production",
  aesSecret: process.env.AES_SECRET || "0123456789abcdef0123456789abcdef",
  tokenTtl: "7d",
  refreshTokenDays: 30
};

export type UserRole = "BUYER" | "SELLER" | "ADMIN";
export type ProductCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR";
export type ProductStatus = "DRAFT" | "LISTED" | "UNLISTED" | "SOLD_OUT";
export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "SHIPPED" | "COMPLETED" | "CANCELLED";
