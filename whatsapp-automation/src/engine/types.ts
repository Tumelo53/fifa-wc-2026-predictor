import type { Business, Contact, Conversation, PrismaClient } from "@prisma/client";
import type { AiAnswerer } from "../services/ai.js";
import type { CartLine } from "../services/order.service.js";
import type { InboundMessage, OutboundMessage } from "../whatsapp/types.js";

/** Conversation states. The value is what lands in Conversation.state. */
export const State = {
  Menu: "MENU",
  Faq: "FAQ",
  BookService: "BOOK_SERVICE",
  BookDay: "BOOK_DAY",
  BookSlot: "BOOK_SLOT",
  BookConfirm: "BOOK_CONFIRM",
  OrderBrowse: "ORDER_BROWSE",
  OrderQuantity: "ORDER_QUANTITY",
  OrderCart: "ORDER_CART",
  OrderAddress: "ORDER_ADDRESS",
  OrderConfirm: "ORDER_CONFIRM",
  Handoff: "HANDOFF",
} as const;

export type StateName = (typeof State)[keyof typeof State];

/** Everything a flow may stash between turns. Persisted as Conversation.context. */
export interface ConversationContext {
  booking?: {
    serviceId?: string;
    /** Local calendar day chosen, as "YYYY-MM-DD". */
    day?: string;
    /** Chosen slot as an ISO instant. */
    startIso?: string;
  };
  order?: {
    lines?: CartLine[];
    pendingProductId?: string;
    address?: string;
  };
  faq?: {
    /** Consecutive questions the bot could not answer. */
    misses?: number;
  };
}

export interface FlowContext {
  business: Business;
  contact: Contact;
  conversation: Conversation;
  message: InboundMessage;
  context: ConversationContext;
  prisma: PrismaClient;
  ai: AiAnswerer;
  now: Date;
}

export interface FlowResult {
  replies: OutboundMessage[];
  state: StateName;
  context: ConversationContext;
  /** Set to start a human handoff window. */
  handoffUntil?: Date | null;
}

export type Flow = (ctx: FlowContext) => Promise<FlowResult>;

/** Prefixes keep selection ids unambiguous across flows. */
export const Action = {
  menuFaq: "menu:faq",
  menuBook: "menu:book",
  menuOrder: "menu:order",
  menuAgent: "menu:agent",
  service: (id: string) => `svc:${id}`,
  day: (isoDay: string) => `day:${isoDay}`,
  slot: (iso: string) => `slot:${iso}`,
  product: (id: string) => `prod:${id}`,
  confirmYes: "confirm:yes",
  confirmNo: "confirm:no",
  cartCheckout: "cart:checkout",
  cartMore: "cart:more",
  cartClear: "cart:clear",
  back: "nav:menu",
} as const;

export function parseAction(selectionId: string | undefined, prefix: string): string | null {
  if (!selectionId) return null;
  if (!selectionId.startsWith(`${prefix}:`)) return null;
  return selectionId.slice(prefix.length + 1);
}

export function text(body: string): OutboundMessage {
  return { kind: "text", body };
}
