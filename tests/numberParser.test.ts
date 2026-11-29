import { describe, it, expect } from "vitest";
import { parseAmountPaise, formatPaise } from "../src/lib/numberParser";

describe("parseAmountPaise", () => {
  it("₹450", () => expect(parseAmountPaise("₹450")).toBe(45000));
  it("450 rupees", () => expect(parseAmountPaise("450 rupees")).toBe(45000));
  it("450 baaki", () => expect(parseAmountPaise("450 baaki")).toBe(45000));
  it("1,200", () => expect(parseAmountPaise("1,200")).toBe(120000));
  it("1200", () => expect(parseAmountPaise("1200")).toBe(120000));
  it("nooru → ₹100", () => expect(parseAmountPaise("nooru")).toBe(10000));
  it("aayiram → ₹1000", () => expect(parseAmountPaise("aayiram")).toBe(100000));
  it("irupathu → ₹20", () => expect(parseAmountPaise("irupathu")).toBe(2000));
  it("sau → ₹100", () => expect(parseAmountPaise("sau")).toBe(10000));
  it("hazaar → ₹1000", () => expect(parseAmountPaise("hazaar")).toBe(100000));
  it("paanch sau → ₹500", () => expect(parseAmountPaise("paanch sau")).toBe(50000));
  it("five hundred → ₹500", () => expect(parseAmountPaise("five hundred rupees")).toBe(50000));
  it("twelve hundred → ₹1200", () => expect(parseAmountPaise("twelve hundred")).toBe(120000));
  it("3500 → ₹3500", () => expect(parseAmountPaise("3500 rupees")).toBe(350000));
  it("laksham → ₹1,00,000", () => expect(parseAmountPaise("laksham")).toBe(10000000));
  it("returns null for empty", () => expect(parseAmountPaise("")).toBeNull());
  it("returns null for name-only", () => expect(parseAmountPaise("Ramesh anna")).toBeNull());
});

describe("formatPaise", () => {
  it("₹450", () => expect(formatPaise(45000)).toBe("₹450"));
  it("₹1,200", () => expect(formatPaise(120000)).toMatch("1,200"));
  it("₹3,500", () => expect(formatPaise(350000)).toMatch("3,500"));
  it("₹1,50,000", () => expect(formatPaise(15000000)).toMatch("1,50,000"));
});
