import {
  addToCart,
  cartTotalCents,
  formatMoney,
  parseQuantity,
  renderCart,
  type CartLine,
} from "../../services/order.service.js";
import { makeReference } from "../../services/booking.service.js";
import type { OutboundSection } from "../../whatsapp/types.js";
import { Action, State, parseAction, type Flow, type FlowResult } from "../types.js";

const MAX_PRODUCTS_SHOWN = 9;

function lines(ctx: Parameters<Flow>[0]): CartLine[] {
  return ctx.context.order?.lines ?? [];
}

/** Step 1 — browse the catalogue. */
export const orderBrowseFlow: Flow = async (ctx): Promise<FlowResult> => {
  const chosen = parseAction(ctx.message.selectionId, "prod");
  if (chosen) {
    const product = await ctx.prisma.product.findFirst({
      where: { id: chosen, businessId: ctx.business.id, active: true },
    });

    if (!product) {
      return {
        replies: [{ kind: "text", body: "That item is no longer available." }],
        state: State.OrderBrowse,
        context: ctx.context,
      };
    }

    return {
      replies: [
        {
          kind: "text",
          body: `*${product.name}* — ${formatMoney(product.priceCents)}\n\nHow many would you like? Reply with a number.`,
        },
      ],
      state: State.OrderQuantity,
      context: { ...ctx.context, order: { ...ctx.context.order, lines: lines(ctx), pendingProductId: product.id } },
    };
  }

  if (ctx.message.selectionId === Action.cartCheckout) {
    return { replies: [], state: State.OrderCart, context: ctx.context };
  }

  const products = await ctx.prisma.product.findMany({
    where: { businessId: ctx.business.id, active: true },
    orderBy: { name: "asc" },
    take: MAX_PRODUCTS_SHOWN,
  });

  if (products.length === 0) {
    return {
      replies: [{ kind: "text", body: "Our catalogue is empty right now — check back soon." }],
      state: State.Menu,
      context: ctx.context,
    };
  }

  const rows: OutboundSection["rows"] = products.map((product) => ({
    id: Action.product(product.id),
    title: product.name,
    description: [formatMoney(product.priceCents), product.description].filter(Boolean).join(" · "),
  }));

  const cart = lines(ctx);
  if (cart.length > 0) {
    rows.push({
      id: Action.cartCheckout,
      title: "Checkout",
      description: `${cart.length} item(s) · ${formatMoney(cartTotalCents(cart))}`,
    });
  }

  return {
    replies: [
      {
        kind: "list",
        header: "Our catalogue",
        body: cart.length > 0 ? renderCart(cart) : "Tap an item to add it to your basket.",
        buttonLabel: "Browse",
        sections: [{ title: "Items", rows }],
      },
    ],
    state: State.OrderBrowse,
    context: { ...ctx.context, order: { ...ctx.context.order, lines: cart } },
  };
};

/** Step 2 — how many? */
export const orderQuantityFlow: Flow = async (ctx): Promise<FlowResult> => {
  const productId = ctx.context.order?.pendingProductId;
  if (!productId) {
    return { replies: [], state: State.OrderBrowse, context: ctx.context };
  }

  const quantity = parseQuantity(ctx.message.text);
  if (quantity === null) {
    return {
      replies: [{ kind: "text", body: "Please reply with a number between 1 and 99." }],
      state: State.OrderQuantity,
      context: ctx.context,
    };
  }

  const product = await ctx.prisma.product.findFirst({
    where: { id: productId, businessId: ctx.business.id, active: true },
  });
  if (!product) {
    return {
      replies: [{ kind: "text", body: "That item just went out of stock." }],
      state: State.OrderBrowse,
      context: { ...ctx.context, order: { ...ctx.context.order, pendingProductId: undefined } },
    };
  }

  if (product.stock !== null && product.stock < quantity) {
    return {
      replies: [
        {
          kind: "text",
          body: `We only have ${product.stock} of those left. Reply with a smaller number.`,
        },
      ],
      state: State.OrderQuantity,
      context: ctx.context,
    };
  }

  const updated = addToCart(lines(ctx), {
    productId: product.id,
    name: product.name,
    unitPriceCents: product.priceCents,
    quantity,
  });

  return {
    replies: [
      {
        kind: "buttons",
        body: `Added.\n\n${renderCart(updated)}`,
        buttons: [
          { id: Action.cartMore, title: "Add more" },
          { id: Action.cartCheckout, title: "Checkout" },
          { id: Action.cartClear, title: "Empty basket" },
        ],
      },
    ],
    state: State.OrderCart,
    context: { ...ctx.context, order: { ...ctx.context.order, lines: updated, pendingProductId: undefined } },
  };
};

/** Step 3 — basket actions. */
export const orderCartFlow: Flow = async (ctx): Promise<FlowResult> => {
  const cart = lines(ctx);

  if (ctx.message.selectionId === Action.cartMore) {
    return { replies: [], state: State.OrderBrowse, context: ctx.context };
  }

  if (ctx.message.selectionId === Action.cartClear) {
    return {
      replies: [{ kind: "text", body: "Basket emptied." }],
      state: State.Menu,
      context: { ...ctx.context, order: undefined },
    };
  }

  if (ctx.message.selectionId === Action.cartCheckout) {
    if (cart.length === 0) {
      return { replies: [], state: State.OrderBrowse, context: ctx.context };
    }
    return {
      replies: [
        {
          kind: "text",
          body: "Almost done — what's the delivery address? Reply with the street, suburb and city.",
        },
      ],
      state: State.OrderAddress,
      context: ctx.context,
    };
  }

  return {
    replies: [
      {
        kind: "buttons",
        body: renderCart(cart),
        buttons: [
          { id: Action.cartMore, title: "Add more" },
          { id: Action.cartCheckout, title: "Checkout" },
          { id: Action.cartClear, title: "Empty basket" },
        ],
      },
    ],
    state: State.OrderCart,
    context: ctx.context,
  };
};

/** Step 4 — delivery address. */
export const orderAddressFlow: Flow = async (ctx): Promise<FlowResult> => {
  const address =
    ctx.message.kind === "location" ? ctx.message.text : ctx.message.text.trim();

  if (address.length < 6) {
    return {
      replies: [
        { kind: "text", body: "That address looks too short. Please send the street, suburb and city." },
      ],
      state: State.OrderAddress,
      context: ctx.context,
    };
  }

  const cart = lines(ctx);

  return {
    replies: [
      {
        kind: "buttons",
        header: "Confirm your order",
        body: `${renderCart(cart)}\n\n*Deliver to:*\n${address}`,
        buttons: [
          { id: Action.confirmYes, title: "Place order" },
          { id: Action.confirmNo, title: "Cancel" },
        ],
      },
    ],
    state: State.OrderConfirm,
    context: { ...ctx.context, order: { ...ctx.context.order, lines: cart, address } },
  };
};

/** Step 5 — write the order. */
export const orderConfirmFlow: Flow = async (ctx): Promise<FlowResult> => {
  const cart = lines(ctx);
  const address = ctx.context.order?.address;

  if (ctx.message.selectionId === Action.confirmNo || ctx.message.selectionId === Action.back) {
    return {
      replies: [{ kind: "text", body: "Order cancelled — nothing was charged." }],
      state: State.Menu,
      context: { ...ctx.context, order: undefined },
    };
  }

  if (ctx.message.selectionId !== Action.confirmYes) {
    return {
      replies: [
        {
          kind: "buttons",
          body: `${renderCart(cart)}\n\n*Deliver to:*\n${address ?? "—"}`,
          buttons: [
            { id: Action.confirmYes, title: "Place order" },
            { id: Action.confirmNo, title: "Cancel" },
          ],
        },
      ],
      state: State.OrderConfirm,
      context: ctx.context,
    };
  }

  if (cart.length === 0 || !address) {
    return { replies: [], state: State.OrderBrowse, context: ctx.context };
  }

  const order = await ctx.prisma.order.create({
    data: {
      businessId: ctx.business.id,
      contactId: ctx.contact.id,
      reference: makeReference("OR"),
      status: "pending",
      totalCents: cartTotalCents(cart),
      deliveryAddress: address,
      items: {
        create: cart.map((line) => ({
          productId: line.productId,
          nameSnapshot: line.name,
          unitPriceCents: line.unitPriceCents,
          quantity: line.quantity,
        })),
      },
    },
  });

  return {
    replies: [
      {
        kind: "text",
        body:
          `Order placed! ✅\n\nReference: *${order.reference}*\n` +
          `Total: *${formatMoney(order.totalCents)}*\n\n` +
          "We'll message you here as soon as it's on the way.",
      },
    ],
    state: State.Menu,
    context: { ...ctx.context, order: undefined },
  };
};
