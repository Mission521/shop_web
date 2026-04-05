import type { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { verifyAccessToken } from "./lib/auth.js";
import type { UserRole } from "./config.js";

export const securityMiddleware = [
  helmet({
    contentSecurityPolicy: false
  }),
  cors({
    origin: true,
    credentials: true
  }),
  rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true
  })
];

const sanitizeInput = (value: unknown): unknown => {
  if (typeof value === "string") {
    return value.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeInput);
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, sanitizeInput(item)])
    );
  }
  return value;
};

const csrfExemptRoutes = new Set([
  "/api/auth/register",
  "/api/auth/login",
  "/api/auth/refresh",
  "/api/auth/oauth/wechat",
  "/api/auth/oauth/qq",
  "/api/auth/oauth/alipay"
]);

export const sanitizeBody = (req: Request, _res: Response, next: NextFunction) => {
  if (req.body) {
    req.body = sanitizeInput(req.body);
  }
  next();
};

export const csrfGuard = (req: Request, res: Response, next: NextFunction) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || csrfExemptRoutes.has(req.path)) {
    return next();
  }

  const cookieToken = req.cookies?.["csrf-token"];
  const headerToken = req.headers["x-csrf-token"];
  if (cookieToken && headerToken && headerToken === cookieToken) {
    return next();
  }

  return res.status(403).json({ message: "Invalid CSRF token" });
};

export const authGuard = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (!token) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  try {
    const payload = verifyAccessToken(token);
    (req as Request & { user?: typeof payload }).user = payload;
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }
};

export const roleGuard = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = (req as Request & { user?: { role: UserRole } }).user;
    if (!user || !roles.includes(user.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }
    return next();
  };
};

export const errorHandler = (
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  return res.status(400).json({
    message: error.message || "Unexpected error"
  });
};
