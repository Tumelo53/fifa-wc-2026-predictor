import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { log } from "../lib/logger.js";

/**
 * AI fallback for questions the tenant's FAQ list doesn't match verbatim.
 *
 * The model is deliberately fenced in: it may only answer from the supplied FAQ
 * entries and business profile, and must say so when it can't. A customer on
 * WhatsApp reads the reply as coming from the business, so an invented answer is
 * worse than a handoff to a human.
 */

const AnswerSchema = z.object({
  answer: z
    .string()
    .describe("Reply to send to the customer on WhatsApp. Plain text, under 600 characters."),
  grounded: z
    .boolean()
    .describe("True only if the answer is supported by the supplied FAQ entries or business profile."),
  suggest_handoff: z
    .boolean()
    .describe("True if a human from the business should take over this conversation."),
});

export type AiAnswer = z.infer<typeof AnswerSchema>;

export interface FaqSource {
  question: string;
  answer: string;
}

export interface AnswerRequest {
  businessName: string;
  /** Free-text description of the business, hours, location, policies. */
  profile?: string;
  faqs: FaqSource[];
  question: string;
  /** Recent turns for pronoun resolution, oldest first. */
  history?: { role: "user" | "assistant"; text: string }[];
}

export interface AiAnswerer {
  answer(request: AnswerRequest): Promise<AiAnswer | null>;
}

/** Used when AI_ENABLED=false or no API key is configured. */
export class DisabledAnswerer implements AiAnswerer {
  async answer(): Promise<AiAnswer | null> {
    return null;
  }
}

const SYSTEM_RULES = `You answer customer questions on WhatsApp on behalf of a business.

Rules:
- Answer ONLY from the FAQ entries and business profile given below. Never invent prices, times, availability, addresses or policies.
- If the answer is not in the material, set grounded to false and write a short reply saying you'll get someone from the business to help.
- Set suggest_handoff to true for complaints, refunds, cancellations, anything involving money already paid, or anything you could not answer.
- Write like a helpful person on WhatsApp: warm, direct, under 600 characters, no markdown headings, no bullet symbols other than "-".
- Match the language the customer writes in.`;

export class ClaudeAnswerer implements AiAnswerer {
  private readonly client: Anthropic;

  constructor(client?: Anthropic) {
    this.client = client ?? new Anthropic();
  }

  async answer(request: AnswerRequest): Promise<AiAnswer | null> {
    // Stable, per-tenant prefix — cached so repeat questions only bill the tail.
    const reference = [
      `Business: ${request.businessName}`,
      request.profile ? `\nProfile:\n${request.profile}` : "",
      request.faqs.length > 0
        ? `\nFAQ entries:\n${request.faqs.map((f, i) => `${i + 1}. Q: ${f.question}\n   A: ${f.answer}`).join("\n")}`
        : "\nFAQ entries: (none supplied)",
    ].join("\n");

    try {
      const response = await this.client.messages.parse({
        model: "claude-opus-5",
        // Short customer-service replies; the customer is waiting in a chat, so
        // this is capped well below the usual default on purpose.
        max_tokens: 2000,
        // Low effort keeps reply latency conversational. The task is grounded
        // lookup over a small document, not open-ended reasoning.
        output_config: {
          effort: "low",
          format: zodOutputFormat(AnswerSchema),
        },
        system: [
          { type: "text", text: SYSTEM_RULES },
          { type: "text", text: reference, cache_control: { type: "ephemeral" } },
        ],
        messages: [
          ...(request.history ?? []).map((turn) => ({
            role: turn.role,
            content: turn.text,
          })),
          { role: "user" as const, content: request.question },
        ],
      });

      // A safety decline is not an error — hand the customer to a human.
      if (response.stop_reason === "refusal") {
        log.warn("ai answer refused", { category: response.stop_details?.category });
        return null;
      }

      const parsed = response.parsed_output;
      if (!parsed) {
        log.warn("ai answer did not parse", { stopReason: response.stop_reason });
        return null;
      }

      log.debug("ai answer", {
        grounded: parsed.grounded,
        cacheRead: response.usage.cache_read_input_tokens,
      });

      return parsed;
    } catch (error) {
      // The bot must keep working when Claude is unreachable.
      log.error("ai answer failed", { error: error instanceof Error ? error.message : String(error) });
      return null;
    }
  }
}

export function buildAnswerer(enabled: boolean, apiKey: string | undefined): AiAnswerer {
  if (!enabled || !apiKey) {
    log.info("ai fallback disabled", { enabled, hasKey: Boolean(apiKey) });
    return new DisabledAnswerer();
  }
  return new ClaudeAnswerer(new Anthropic({ apiKey }));
}
