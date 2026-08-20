import { describe, expect, it } from "vitest";
import {
  addToCart,
  cartTotalCents,
  formatMoney,
  parseQuantity,
  renderCart,
  type CartLine,
} from "../src/services/order.service.js";

const shampoo: CartLine = { productId: "p1", name: "Shampoo", unitPriceCents: 18_000, quantity: 1 };
const oil: CartLine = { productId: "p2", name: "Hair oil", unitPriceCents: 12_500, quantity: 2 };

describe("cart", () => {
  it("totals line quantities", () => {
    expect(cartTotalCents([shampoo, oil])).toBe(18_000 + 25_000);
  });

  it("merges a repeat product instead of duplicating it", () => {
    const cart = addToCart([shampoo], { ...shampoo, quantity: 3 });
    expect(cart).toHaveLength(1);
    expect(cart[0]?.quantity).toBe(4);
  });

  it("appends a new product", () => {
    expect(addToCart([shampoo], oil)).toHaveLength(2);
  });

  it("renders a readable basket", () => {
    expect(renderCart([oil])).toContain("2 × Hair oil — R250.00");
    expect(renderCart([])).toBe("Your basket is empty.");
  });

  it("formats money in rands", () => {
    expect(formatMoney(45_000)).toBe("R450.00");
    expect(formatMoney(0)).toBe("R0.00");
  });
});

describe("parseQuantity", () => {
  it("accepts a plain number in range", () => {
    expect(parseQuantity("3")).toBe(3);
    expect(parseQuantity("  12 ")).toBe(12);
  });

  it("rejects anything else", () => {
    expect(parseQuantity("two")).toBeNull();
    expect(parseQuantity("0")).toBeNull();
    expect(parseQuantity("100")).toBeNull();
    expect(parseQuantity("2 please")).toBeNull();
    expect(parseQuantity("")).toBeNull();
  });
});
