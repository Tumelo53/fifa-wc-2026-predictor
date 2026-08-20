export interface CartLine {
  productId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export function cartTotalCents(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.unitPriceCents * line.quantity, 0);
}

/** Add to the cart, merging quantities when the product is already in it. */
export function addToCart(lines: CartLine[], addition: CartLine): CartLine[] {
  const existing = lines.find((l) => l.productId === addition.productId);
  if (!existing) return [...lines, addition];
  return lines.map((l) =>
    l.productId === addition.productId ? { ...l, quantity: l.quantity + addition.quantity } : l,
  );
}

export function formatMoney(cents: number, currency = "R"): string {
  return `${currency}${(cents / 100).toFixed(2)}`;
}

export function renderCart(lines: CartLine[], currency = "R"): string {
  if (lines.length === 0) return "Your basket is empty.";
  const body = lines
    .map((l) => `• ${l.quantity} × ${l.name} — ${formatMoney(l.unitPriceCents * l.quantity, currency)}`)
    .join("\n");
  return `${body}\n\n*Total: ${formatMoney(cartTotalCents(lines), currency)}*`;
}

/** Parse a quantity reply. Returns null when it isn't a usable number. */
export function parseQuantity(input: string, max = 99): number | null {
  const match = input.trim().match(/^(\d{1,3})$/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 1 || value > max) return null;
  return value;
}
