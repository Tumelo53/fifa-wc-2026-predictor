import { beforeEach, describe, expect, it, vi } from "vitest";
import { handleInbound, withinServiceWindow, type RouterDeps } from "../src/engine/router.js";
import { State } from "../src/engine/types.js";
import type { WhatsAppClient } from "../src/whatsapp/client.js";
import type { InboundMessage, OutboundMessage } from "../src/whatsapp/types.js";

const NOW = new Date("2026-07-15T09:00:00Z");

const business = {
  id: "biz-1",
  name: "Bella Hair Studio",
  slug: "bella-hair",
  timezone: "Africa/Johannesburg",
  phoneNumberId: "PNID-1",
  greeting: null,
  handoffNumber: null,
  faqEnabled: true,
  bookingEnabled: true,
  orderingEnabled: true,
  active: true,
};

const contact = { id: "contact-1", businessId: "biz-1", waId: "27821234567", optedOut: false };

const conversation = {
  id: "conv-1",
  businessId: "biz-1",
  contactId: "contact-1",
  state: State.Menu,
  context: {},
  lastInboundAt: NOW,
  handoffUntil: null as Date | null,
};

function inbound(overrides: Partial<InboundMessage> = {}): InboundMessage {
  return {
    waMessageId: "wamid.in.1",
    from: contact.waId,
    phoneNumberId: "PNID-1",
    timestamp: NOW,
    kind: "text",
    text: "hi",
    raw: {},
    ...overrides,
  };
}

function makeDeps(overrides: {
  existingMessage?: unknown;
  conversation?: Partial<typeof conversation>;
  contact?: Partial<typeof contact>;
  business?: unknown;
} = {}) {
  const sent: { to: string; message: OutboundMessage }[] = [];

  const client: WhatsAppClient = {
    send: vi.fn(async (to: string, message: OutboundMessage) => {
      sent.push({ to, message });
      return { waMessageId: `wamid.out.${sent.length}` };
    }),
  };

  // Typed args so assertions on mock.calls[0][0] stay type-safe.
  const conversationUpdate = vi.fn(async (_args: { data: Record<string, unknown> }) => conversation);
  const contactUpdate = vi.fn(async (_args: { where: unknown; data: unknown }) => contact);

  const prisma = {
    // `?? business` would swallow a deliberate null, so check for the key.
    business: {
      findFirst: vi.fn(async () => ("business" in overrides ? overrides.business : business)),
    },
    message: {
      findUnique: vi.fn(async () => overrides.existingMessage ?? null),
      create: vi.fn(async () => ({})),
      findMany: vi.fn(async () => []),
    },
    contact: {
      upsert: vi.fn(async () => ({ ...contact, ...overrides.contact })),
      update: contactUpdate,
    },
    conversation: {
      upsert: vi.fn(async () => ({ ...conversation, ...overrides.conversation })),
      update: conversationUpdate,
    },
  };

  const deps = {
    prisma,
    ai: { answer: vi.fn(async () => null) },
    clientFor: vi.fn(async () => client),
    now: () => NOW,
  } as unknown as RouterDeps;

  return { deps, sent, conversationUpdate, contactUpdate };
}

describe("handleInbound", () => {
  beforeEach(() => vi.clearAllMocks());

  it("greets an unknown customer with the main menu", async () => {
    const { deps, sent } = makeDeps();
    const result = await handleInbound(deps, inbound());

    expect(result.status).toBe("handled");
    expect(sent).toHaveLength(1);
    expect(sent[0]?.message.kind).toBe("list");
    expect(sent[0]?.to).toBe(contact.waId);
  });

  it("ignores a redelivered webhook", async () => {
    const { deps, sent } = makeDeps({ existingMessage: { id: "already-there" } });
    const result = await handleInbound(deps, inbound());

    expect(result.status).toBe("duplicate");
    expect(sent).toHaveLength(0);
  });

  it("ignores traffic for a phone number that belongs to nobody", async () => {
    const { deps, sent } = makeDeps({ business: null });
    const result = await handleInbound(deps, inbound({ phoneNumberId: "PNID-unknown" }));

    expect(result.status).toBe("unknown_tenant");
    expect(sent).toHaveLength(0);
  });

  it("stays silent while a human has the conversation", async () => {
    const { deps, sent } = makeDeps({
      conversation: { handoffUntil: new Date(NOW.getTime() + 30 * 60_000) },
    });

    const result = await handleInbound(deps, inbound({ text: "any update?" }));
    expect(result.status).toBe("silent");
    expect(sent).toHaveLength(0);
  });

  it("lets the customer take the bot back mid-handoff", async () => {
    const { deps, sent, conversationUpdate } = makeDeps({
      conversation: { handoffUntil: new Date(NOW.getTime() + 30 * 60_000) },
    });

    const result = await handleInbound(deps, inbound({ text: "menu" }));
    expect(result.status).toBe("handled");
    expect(sent).toHaveLength(1);
    expect(conversationUpdate.mock.calls[0]?.[0]).toMatchObject({
      data: { state: State.Menu, handoffUntil: null },
    });
  });

  it("starts a handoff when the customer asks for a person", async () => {
    const { deps, sent, conversationUpdate } = makeDeps();
    await handleInbound(deps, inbound({ text: "agent" }));

    const call = conversationUpdate.mock.calls[0]?.[0];
    expect(call).toMatchObject({ data: { state: State.Handoff } });
    expect((call?.data.handoffUntil as Date).getTime()).toBeGreaterThan(NOW.getTime());
    expect(sent[0]?.message.kind).toBe("text");
  });

  it("opts a customer out on 'stop' and back in on 'menu'", async () => {
    const optOut = makeDeps();
    const result = await handleInbound(optOut.deps, inbound({ text: "STOP" }));
    expect(result.status).toBe("opted_out");
    expect(optOut.contactUpdate).toHaveBeenCalledWith({
      where: { id: contact.id },
      data: { optedOut: true },
    });

    const optedOut = makeDeps({ contact: { optedOut: true } });
    const ignored = await handleInbound(optedOut.deps, inbound({ text: "hello?" }));
    expect(ignored.status).toBe("silent");

    const resumed = makeDeps({ contact: { optedOut: true } });
    const back = await handleInbound(resumed.deps, inbound({ text: "menu" }));
    expect(back.status).toBe("handled");
    expect(resumed.contactUpdate).toHaveBeenCalledWith({
      where: { id: contact.id },
      data: { optedOut: false },
    });
  });

  it("chains a silent transition into the flow that speaks", async () => {
    const { deps, sent, conversationUpdate } = makeDeps();
    // Tapping "Ask a question" moves to FAQ, which prompts for the question.
    await handleInbound(deps, inbound({ kind: "selection", selectionId: "menu:faq", text: "Ask a question" }));

    expect(conversationUpdate.mock.calls[0]?.[0]).toMatchObject({ data: { state: State.Faq } });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.message).toMatchObject({ kind: "text" });
  });
});

describe("withinServiceWindow", () => {
  it("is open inside 24 hours and closed outside it", () => {
    const lastInbound = new Date("2026-07-15T09:00:00Z");
    expect(withinServiceWindow(lastInbound, new Date("2026-07-16T08:59:00Z"))).toBe(true);
    expect(withinServiceWindow(lastInbound, new Date("2026-07-16T09:01:00Z"))).toBe(false);
  });
});
