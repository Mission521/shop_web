import { describe, expect, it } from "vitest";
import {
  decryptPaymentReference,
  encryptPaymentReference,
  maskPhone
} from "../src/lib/auth.js";

describe("auth helpers", () => {
  it("encrypts and decrypts payment data", () => {
    const raw = "ALIPAY:trade_no_123";
    const encrypted = encryptPaymentReference(raw);
    expect(decryptPaymentReference(encrypted)).toBe(raw);
  });

  it("masks phone numbers", () => {
    expect(maskPhone("13812345678")).toBe("138****5678");
  });
});
