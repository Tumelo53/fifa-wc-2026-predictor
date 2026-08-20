import { log } from "../lib/logger.js";
import type { OutboundMessage } from "./types.js";

/**
 * Cloud API field limits. Exceeding any of them makes Meta reject the whole
 * message with a 400, so every string is clamped before it goes out.
 */
export const LIMITS = {
  textBody: 4096,
  interactiveBody: 1024,
  header: 60,
  footer: 60,
  buttonTitle: 20,
  maxButtons: 3,
  listButtonLabel: 20,
  maxListRows: 10,
  maxListSections: 10,
  rowTitle: 24,
  rowDescription: 72,
} as const;

export function clamp(value: string, max: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

export interface SendResult {
  waMessageId: string;
}

export interface WhatsAppClient {
  send(to: string, message: OutboundMessage): Promise<SendResult>;
}

export class WhatsAppApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: number | undefined,
    message: string,
  ) {
    super(message);
    this.name = "WhatsAppApiError";
  }

  /** Meta's throttling and transient server codes are worth another attempt. */
  get retryable(): boolean {
    return this.status === 429 || this.status >= 500 || this.code === 131_026;
  }
}

/** Build the Graph API request body for an outbound message. */
export function renderMessage(to: string, message: OutboundMessage): Record<string, unknown> {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to };

  if (message.kind === "text") {
    return { ...base, type: "text", text: { preview_url: false, body: clamp(message.body, LIMITS.textBody) } };
  }

  if (message.kind === "buttons") {
    return {
      ...base,
      type: "interactive",
      interactive: {
        type: "button",
        ...(message.header ? { header: { type: "text", text: clamp(message.header, LIMITS.header) } } : {}),
        body: { text: clamp(message.body, LIMITS.interactiveBody) },
        ...(message.footer ? { footer: { text: clamp(message.footer, LIMITS.footer) } } : {}),
        action: {
          buttons: message.buttons.slice(0, LIMITS.maxButtons).map((b) => ({
            type: "reply",
            reply: { id: b.id, title: clamp(b.title, LIMITS.buttonTitle) },
          })),
        },
      },
    };
  }

  // List messages cap total rows across all sections, not per section.
  let budget = LIMITS.maxListRows;
  const sections = [];
  for (const section of message.sections.slice(0, LIMITS.maxListSections)) {
    if (budget <= 0) break;
    const rows = section.rows.slice(0, budget).map((r) => ({
      id: r.id,
      title: clamp(r.title, LIMITS.rowTitle),
      ...(r.description ? { description: clamp(r.description, LIMITS.rowDescription) } : {}),
    }));
    if (rows.length === 0) continue;
    budget -= rows.length;
    sections.push({ ...(section.title ? { title: clamp(section.title, LIMITS.rowTitle) } : {}), rows });
  }

  return {
    ...base,
    type: "interactive",
    interactive: {
      type: "list",
      ...(message.header ? { header: { type: "text", text: clamp(message.header, LIMITS.header) } } : {}),
      body: { text: clamp(message.body, LIMITS.interactiveBody) },
      ...(message.footer ? { footer: { text: clamp(message.footer, LIMITS.footer) } } : {}),
      action: { button: clamp(message.buttonLabel, LIMITS.listButtonLabel), sections },
    },
  };
}

export interface CloudApiOptions {
  phoneNumberId: string;
  accessToken: string;
  graphVersion: string;
  /** Injectable for tests. */
  fetchImpl?: typeof fetch;
  maxAttempts?: number;
}

/** Live Cloud API client for one tenant phone number. */
export class CloudApiClient implements WhatsAppClient {
  private readonly fetchImpl: typeof fetch;
  private readonly maxAttempts: number;

  constructor(private readonly options: CloudApiOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.maxAttempts = options.maxAttempts ?? 3;
  }

  async send(to: string, message: OutboundMessage): Promise<SendResult> {
    const url = `https://graph.facebook.com/${this.options.graphVersion}/${this.options.phoneNumberId}/messages`;
    const body = JSON.stringify(renderMessage(to, message));

    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        const response = await this.fetchImpl(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.options.accessToken}`,
            "Content-Type": "application/json",
          },
          body,
        });

        const json = (await response.json().catch(() => ({}))) as {
          messages?: { id?: string }[];
          error?: { message?: string; code?: number };
        };

        if (!response.ok) {
          const err = new WhatsAppApiError(
            response.status,
            json.error?.code,
            json.error?.message ?? `Cloud API responded ${response.status}`,
          );
          if (!err.retryable || attempt === this.maxAttempts) throw err;
          lastError = err;
        } else {
          const id = json.messages?.[0]?.id;
          if (!id) throw new WhatsAppApiError(response.status, undefined, "Cloud API returned no message id");
          return { waMessageId: id };
        }
      } catch (error) {
        if (error instanceof WhatsAppApiError && !error.retryable) throw error;
        lastError = error;
        if (attempt === this.maxAttempts) break;
      }

      const backoffMs = 250 * 2 ** (attempt - 1);
      log.warn("cloud api send failed, retrying", { attempt, backoffMs, to });
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }

    throw lastError instanceof Error ? lastError : new Error("Cloud API send failed");
  }
}
