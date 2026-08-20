import type {
  DeliveryStatus,
  InboundKind,
  InboundMessage,
  RawInboundMessage,
  WebhookPayload,
} from "./types.js";

function classify(raw: RawInboundMessage): { kind: InboundKind; text: string; selectionId?: string } {
  switch (raw.type) {
    case "text":
      return { kind: "text", text: raw.text?.body?.trim() ?? "" };

    case "interactive": {
      const reply = raw.interactive?.button_reply ?? raw.interactive?.list_reply;
      return {
        kind: "selection",
        text: reply?.title?.trim() ?? "",
        selectionId: reply?.id,
      };
    }

    // Quick-reply tap on a template message.
    case "button":
      return {
        kind: "selection",
        text: raw.button?.text?.trim() ?? "",
        selectionId: raw.button?.payload,
      };

    case "image":
      return { kind: "media", text: raw.image?.caption?.trim() ?? "" };

    case "audio":
    case "video":
    case "document":
    case "sticker":
      return { kind: "media", text: "" };

    case "location": {
      const loc = raw.location;
      const label = [loc?.name, loc?.address].filter(Boolean).join(", ");
      return { kind: "location", text: label };
    }

    default:
      return { kind: "unsupported", text: "" };
  }
}

/** Flatten a webhook payload into the inbound messages it carries. */
export function parseInboundMessages(payload: WebhookPayload): InboundMessage[] {
  const out: InboundMessage[] = [];

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const value = change.value;
      const phoneNumberId = value?.metadata?.phone_number_id;
      if (!phoneNumberId) continue;

      const profileName = value?.contacts?.[0]?.profile?.name;

      for (const raw of value?.messages ?? []) {
        if (!raw.id || !raw.from) continue;
        const { kind, text, selectionId } = classify(raw);
        const seconds = Number(raw.timestamp);

        out.push({
          waMessageId: raw.id,
          from: raw.from,
          phoneNumberId,
          profileName,
          timestamp: Number.isFinite(seconds) ? new Date(seconds * 1000) : new Date(),
          kind,
          text,
          selectionId,
          raw,
        });
      }
    }
  }

  return out;
}

/** Flatten the delivery/read receipts a payload carries. */
export function parseStatuses(payload: WebhookPayload): DeliveryStatus[] {
  const out: DeliveryStatus[] = [];
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const status of change.value?.statuses ?? []) {
        if (!status.id || !status.status) continue;
        out.push({
          waMessageId: status.id,
          status: status.status,
          recipientId: status.recipient_id,
          errors: status.errors,
        });
      }
    }
  }
  return out;
}
