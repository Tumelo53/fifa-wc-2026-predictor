import { describe, expect, it } from "vitest";
import { parseInboundMessages, parseStatuses } from "../src/whatsapp/parse.js";
import type { WebhookPayload } from "../src/whatsapp/types.js";

function envelope(messages: unknown[], statuses: unknown[] = []): WebhookPayload {
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        id: "waba-1",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "27110000000", phone_number_id: "PNID-1" },
              contacts: [{ wa_id: "27821234567", profile: { name: "Thandi" } }],
              messages: messages as never,
              statuses: statuses as never,
            },
          },
        ],
      },
    ],
  };
}

describe("parseInboundMessages", () => {
  it("parses a text message", () => {
    const [message] = parseInboundMessages(
      envelope([
        { id: "wamid.1", from: "27821234567", timestamp: "1770000000", type: "text", text: { body: "  hi there " } },
      ]),
    );

    expect(message).toMatchObject({
      waMessageId: "wamid.1",
      from: "27821234567",
      phoneNumberId: "PNID-1",
      profileName: "Thandi",
      kind: "text",
      text: "hi there",
    });
    expect(message?.timestamp.toISOString()).toBe(new Date(1_770_000_000_000).toISOString());
  });

  it("parses an interactive list reply into a selection", () => {
    const [message] = parseInboundMessages(
      envelope([
        {
          id: "wamid.2",
          from: "27821234567",
          timestamp: "1770000001",
          type: "interactive",
          interactive: { type: "list_reply", list_reply: { id: "menu:book", title: "Book an appointment" } },
        },
      ]),
    );

    expect(message).toMatchObject({ kind: "selection", selectionId: "menu:book", text: "Book an appointment" });
  });

  it("parses a template quick-reply button tap", () => {
    const [message] = parseInboundMessages(
      envelope([
        {
          id: "wamid.3",
          from: "27821234567",
          timestamp: "1770000002",
          type: "button",
          button: { payload: "confirm:yes", text: "Confirm" },
        },
      ]),
    );

    expect(message).toMatchObject({ kind: "selection", selectionId: "confirm:yes" });
  });

  it("keeps an image caption and marks unknown types unsupported", () => {
    const parsed = parseInboundMessages(
      envelope([
        { id: "wamid.4", from: "27821234567", timestamp: "1", type: "image", image: { id: "m1", caption: "this one" } },
        { id: "wamid.5", from: "27821234567", timestamp: "1", type: "contacts" },
      ]),
    );

    expect(parsed[0]).toMatchObject({ kind: "media", text: "this one" });
    expect(parsed[1]).toMatchObject({ kind: "unsupported", text: "" });
  });

  it("skips messages with no id or sender, and payloads with no phone number id", () => {
    expect(parseInboundMessages(envelope([{ from: "27821234567", type: "text" }]))).toHaveLength(0);
    expect(parseInboundMessages({ entry: [{ changes: [{ value: { messages: [] } }] }] })).toHaveLength(0);
    expect(parseInboundMessages({})).toHaveLength(0);
  });
});

describe("parseStatuses", () => {
  it("extracts delivery receipts and their errors", () => {
    const statuses = parseStatuses(
      envelope(
        [],
        [
          { id: "wamid.out.1", status: "delivered", recipient_id: "27821234567" },
          { id: "wamid.out.2", status: "failed", errors: [{ code: 131_047, title: "Re-engagement message" }] },
        ],
      ),
    );

    expect(statuses).toHaveLength(2);
    expect(statuses[1]?.errors?.[0]?.code).toBe(131_047);
  });
});
