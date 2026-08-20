import type { OutboundMessage, OutboundSection } from "../../whatsapp/types.js";
import { Action, State, type Flow, type FlowResult } from "../types.js";

/** Build the main menu for whichever features the tenant has enabled. */
export function menuMessage(business: {
  name: string;
  greeting: string | null;
  faqEnabled: boolean;
  bookingEnabled: boolean;
  orderingEnabled: boolean;
}): OutboundMessage {
  const rows: OutboundSection["rows"] = [];

  if (business.faqEnabled) {
    rows.push({ id: Action.menuFaq, title: "Ask a question", description: "Hours, prices, directions" });
  }
  if (business.bookingEnabled) {
    rows.push({ id: Action.menuBook, title: "Book an appointment", description: "Pick a service and a time" });
  }
  if (business.orderingEnabled) {
    rows.push({ id: Action.menuOrder, title: "Place an order", description: "Browse and order right here" });
  }
  rows.push({ id: Action.menuAgent, title: "Talk to a person", description: "Hand over to our team" });

  const greeting = business.greeting?.trim() || `Hi! You've reached ${business.name}.`;

  return {
    kind: "list",
    header: business.name,
    body: `${greeting}\n\nWhat can we help you with?`,
    footer: "Reply 'menu' any time to come back here.",
    buttonLabel: "Choose",
    sections: [{ title: "How can we help?", rows }],
  };
}

export const menuFlow: Flow = async (ctx): Promise<FlowResult> => {
  const selection = ctx.message.selectionId;

  if (selection === Action.menuFaq && ctx.business.faqEnabled) {
    return {
      replies: [
        {
          kind: "text",
          body: "Sure — what would you like to know? Type your question and I'll answer.",
        },
      ],
      state: State.Faq,
      context: { ...ctx.context, faq: { misses: 0 } },
    };
  }

  if (selection === Action.menuBook && ctx.business.bookingEnabled) {
    return { replies: [], state: State.BookService, context: { ...ctx.context, booking: {} } };
  }

  if (selection === Action.menuOrder && ctx.business.orderingEnabled) {
    return {
      replies: [],
      state: State.OrderBrowse,
      context: { ...ctx.context, order: { lines: ctx.context.order?.lines ?? [] } },
    };
  }

  if (selection === Action.menuAgent) {
    return { replies: [], state: State.Handoff, context: ctx.context };
  }

  // Anything else (including a free-text opener) gets the menu. When FAQ is the
  // tenant's only feature, treat a typed message as the question itself.
  if (
    ctx.business.faqEnabled &&
    !ctx.business.bookingEnabled &&
    !ctx.business.orderingEnabled &&
    ctx.message.kind === "text" &&
    ctx.message.text.length > 0
  ) {
    return { replies: [], state: State.Faq, context: ctx.context };
  }

  return { replies: [menuMessage(ctx.business)], state: State.Menu, context: ctx.context };
};
