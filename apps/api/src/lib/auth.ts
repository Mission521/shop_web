import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config, type UserRole } from "../config.js";

export type SessionPayload = {
  sub: string;
  role: UserRole;
  username: string;
};

export const hashPassword = async (password: string) => bcrypt.hash(password, 10);
export const verifyPassword = async (password: string, hash: string) => bcrypt.compare(password, hash);

export const signAccessToken = (payload: SessionPayload) =>
  jwt.sign(payload, config.jwtSecret, { expiresIn: config.tokenTtl });

export const verifyAccessToken = (token: string) =>
  jwt.verify(token, config.jwtSecret) as SessionPayload;

export const encryptPaymentReference = (value: string) => {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", Buffer.from(config.aesSecret), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${iv.toString("hex")}:${encrypted.toString("hex")}`;
};

export const decryptPaymentReference = (value: string) => {
  const [ivHex, dataHex] = value.split(":");
  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    Buffer.from(config.aesSecret),
    Buffer.from(ivHex, "hex")
  );
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final()
  ]);
  return decrypted.toString("utf8");
};

export const maskPhone = (value: string) => value.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
