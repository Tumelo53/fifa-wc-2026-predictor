import type { Business, Contact, Conversation, PrismaClient } from "@prisma/client";
import { log } from "../lib/logger.js";
import type { AiAnswerer } from "../services/ai.js";
import type { WhatsAppClient } from "../whatsapp/client.js";
import type { InboundMessage, OutboundMessage } from "../whatsapp/types.js";
import {
  bookConfirmFlow,
  bookDayFlow,
  bookServiceFlow,
  bookSlotFlow,
} from "./flows/booking.js";
import { faqFlow } from "./flows/faq.js";
import { handoffFlow } from "./flows/handoff.js";
import { menuFlow, menuMessage } from "./flows/menu.js";
import {
  orderAddressFlow,
  orderBrowseFlow,
  orderCartFlow,
  orderConfirmFlow,
  orderQuantityFlow,
} from "./flows/order.js";
import {
  State,
  type ConversationContext,
  type Flow,
  type FlowContext,
  type FlowResult,
  type StateName,
} from "./types.js";

/** Meta only permits free-form (non-template) replies within this window. */
export const CUSTOMER_SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** A transition that produces no reply chains into the next state's flow. */
const MAX_CHAIN_HOPS = 4;

const FLOWS: Record<StateName, Flow> = {
  [State.Menu]: menuFlow,
  [State.Faq]: faqFlow,
  [State.BookService]: bookServiceFlow,
  [State.BookDay]: bookDayFlow,
  [State.BookSlot]: bookSlotFlow,
  [State.BookConfirm]: bookConfirmFlow,
  [State.OrderBrowse]: orderBrowseFlow,
  [State.OrderQuantity]: orderQuantityFlow,
  [State.OrderCart]: orderCartFlow,
  [State.OrderAddress]: orderAddressFlow,
  [State.OrderConfirm]: orderConfirmFlow,
  [State.Handoff]: handoffFlow,
};

const MENU_WORDS = new Set([
  "menu", "hi", "hello", "hey", "start", "restart", "bot",
  "hallo", "sawubona", "molo", "dumela", "howzit",
]);
const AGENT_WORDS = new Set(["agent", "human", "person", "operator", "consultant", "support"]);
const STOP_WORDS = new Set(["stop", "unsubscribe", "opt out", "optout"]);

export interface RouterDeps {
  prisma: PrismaClient;
  ai: AiAnswerer;
  /** Resolves the send client for a tenant — injected so tests can fake it. */
  clientFor: (business: Business) => Promise<WhatsAppClient>;
  now?: () => Date;
}

export interface HandleResult {
  status: "handled" | "duplicate" | "unknown_tenant" | "silent" | "opted_out";
  businessId?: string;
  sent?: number;
}

/**
 * Process one inbound message end to end: resolve the tenant, de-duplicate,
 * run the state machine, persist, and send the replies.
 */
export async function handleInbound(deps: RouterDeps, message: InboundMessage): Promise<HandleResult> {
  const now = deps.now?.() ?? new Date();
  const { prisma } = deps;

  const business = await prisma.business.findFirst({
    where: { phoneNumberId: message.phoneNumberId, active: true },
  });

  if (!business) {
    log.warn("inbound for unknown phone number id", { phoneNumberId: message.phoneNumberId });
    return { status: "unknown_tenant" };
  }

  // Meta redelivers webhooks on any non-2xx or timeout, so the message id is
  // the idempotency key. Claim it before doing any work.
  const claimed = await claimMessageId(prisma, message.waMessageId);
  if (!claimed) {
    log.debug("duplicate webhook ignored", { waMessageId: message.waMessageId });
    return { status: "duplicate", businessId: business.id };
  }

  const contact = await prisma.contact.upsert({
    where: { businessId_waId: { businessId: business.id, waId: message.from } },
    create: {
      businessId: business.id,
      waId: message.from,
      name: message.profileName,
      lastSeenAt: now,
    },
    update: {
      lastSeenAt: now,
      ...(message.profileName ? { name: message.profileName } : {}),
    },
  });

  const conversation = await prisma.conversation.upsert({
    where: { contactId: contact.id },
    create: { businessId: business.id, contactId: contact.id, lastInboundAt: now },
    update: { lastInboundAt: now },
  });

  await recordMessage(prisma, business.id, conversation.id, message);

  const lowered = message.text.trim().toLowerCase();

  if (STOP_WORDS.has(lowered)) {
    await prisma.contact.update({ where: { id: contact.id }, data: { optedOut: true } });
    await send(deps, business, conversation, contact, [
      { kind: "text", body: "You're unsubscribed. Send 'menu' any time to start again." },
    ]);
    return { status: "opted_out", businessId: business.id, sent: 1 };
  }

  if (contact.optedOut && !MENU_WORDS.has(lowered)) {
    return { status: "silent", businessId: business.id };
  }
  if (contact.optedOut) {
    await prisma.contact.update({ where: { id: contact.id }, data: { optedOut: false } });
  }

  // A human is on the conversation — stay quiet unless the customer explicitly
  // asks for the bot back.
  const handoffActive = conversation.handoffUntil !== null && conversation.handoffUntil > now;
  if (handoffActive && !MENU_WORDS.has(lowered)) {
    log.info("suppressed during handoff", { conversationId: conversation.id });
    return { status: "silent", businessId: business.id };
  }

  let state = (conversation.state as StateName) ?? State.Menu;
  let context = readContext(conversation);
  let handoffUntil: Date | null | undefined;

  if (MENU_WORDS.has(lowered)) {
    state = State.Menu;
    context = {};
    handoffUntil = null;
  } else if (AGENT_WORDS.has(lowered)) {
    state = State.Handoff;
  }

  const { replies, finalState, finalContext, handoff } = await runFlows({
    deps,
    business,
    contact,
    conversation,
    message,
    now,
    startState: state,
    startContext: context,
  });

  if (handoff !== undefined) handoffUntil = handoff;

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: {
      state: finalState,
      context: finalContext as object,
      ...(handoffUntil !== undefined ? { handoffUntil } : {}),
    },
  });

  const outbound = replies.length > 0 ? replies : [menuMessage(business)];
  const sent = await send(deps, business, conversation, contact, outbound);

  if (finalState === State.Handoff && business.handoffNumber) {
    await notifyHumanAgent(deps, business, contact, message).catch((error) => {
      log.error("handoff notification failed", { error: String(error) });
    });
  }

  return { status: "handled", businessId: business.id, sent };
}

interface RunArgs {
  deps: RouterDeps;
  business: Business;
  contact: Contact;
  conversation: Conversation;
  message: InboundMessage;
  now: Date;
  startState: StateName;
  startContext: ConversationContext;
}

/**
 * Run the flow for the current state. A flow that returns no replies is asking
 * to fall through to the state it just moved to, so chain until one speaks.
 */
async function runFlows(args: RunArgs): Promise<{
  replies: OutboundMessage[];
  finalState: StateName;
  finalContext: ConversationContext;
  handoff?: Date | null;
}> {
  let state = args.startState;
  let context = args.startContext;
  let handoff: Date | null | undefined;
  const replies: OutboundMessage[] = [];

  for (let hop = 0; hop < MAX_CHAIN_HOPS; hop++) {
    const flow = FLOWS[state] ?? menuFlow;

    const flowContext: FlowContext = {
      business: args.business,
      contact: args.contact,
      conversation: args.conversation,
      message: args.message,
      context,
      prisma: args.deps.prisma,
      ai: args.deps.ai,
      now: args.now,
    };

    let result: FlowResult;
    try {
      result = await flow(flowContext);
    } catch (error) {
      log.error("flow failed", {
        state,
        conversationId: args.conversation.id,
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        replies: [
          {
            kind: "text",
            body: "Sorry, something went wrong on our side. Let's start over — reply 'menu'.",
          },
        ],
        finalState: State.Menu,
        finalContext: {},
      };
    }

    replies.push(...result.replies);
    context = result.context;
    if (result.handoffUntil !== undefined) handoff = result.handoffUntil;

    const moved = result.state !== state;
    state = result.state;

    // Stop once the flow has actually said something, or when it stayed put.
    if (result.replies.length > 0 || !moved) break;
  }

  return { replies, finalState: state, finalContext: context, handoff };
}

/**
 * Insert the message id first. A unique-constraint violation means another
 * delivery of the same webhook already claimed it.
 */
async function claimMessageId(prisma: PrismaClient, waMessageId: string): Promise<boolean> {
  const existing = await prisma.message.findUnique({ where: { waMessageId } });
  return existing === null;
}

async function recordMessage(
  prisma: PrismaClient,
  businessId: string,
  conversationId: string,
  message: InboundMessage,
): Promise<void> {
  await prisma.message.create({
    data: {
      businessId,
      conversationId,
      waMessageId: message.waMessageId,
      direction: "in",
      kind: message.kind,
      body: message.text || null,
      payload: message.selectionId ? { selectionId: message.selectionId } : undefined,
    },
  });
}

/** True while the tenant may still send free-form (non-template) messages. */
export function withinServiceWindow(lastInboundAt: Date, now: Date): boolean {
  return now.getTime() - lastInboundAt.getTime() < CUSTOMER_SERVICE_WINDOW_MS;
}

async function send(
  deps: RouterDeps,
  business: Business,
  conversation: Conversation,
  contact: Contact,
  messages: OutboundMessage[],
): Promise<number> {
  const client = await deps.clientFor(business);
  let sent = 0;

  for (const message of messages) {
    try {
      const result = await client.send(contact.waId, message);
      sent += 1;
      await deps.prisma.message.create({
        data: {
          businessId: business.id,
          conversationId: conversation.id,
          waMessageId: result.waMessageId,
          direction: "out",
          kind: message.kind === "text" ? "text" : "selection",
          body: message.body,
          payload: message as unknown as object,
        },
      });
    } catch (error) {
      log.error("send failed", {
        businessId: business.id,
        to: contact.waId,
        error: error instanceof Error ? error.message : String(error),
      });
      break; // Don't fire later messages of a sequence out of order.
    }
  }

  return sent;
}

async function notifyHumanAgent(
  deps: RouterDeps,
  business: Business,
  contact: Contact,
  message: InboundMessage,
): Promise<void> {
  if (!business.handoffNumber) return;
  const client = await deps.clientFor(business);
  await client.send(business.handoffNumber, {
    kind: "text",
    body:
      `🔔 A customer is waiting on WhatsApp.\n\n` +
      `From: ${contact.name ?? "Unknown"} (+${contact.waId})\n` +
      `Last message: ${message.text || "(no text)"}`,
  });
}

function readContext(conversation: Conversation): ConversationContext {
  const raw = conversation.context;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    return raw as ConversationContext;
  }
  return {};
}
