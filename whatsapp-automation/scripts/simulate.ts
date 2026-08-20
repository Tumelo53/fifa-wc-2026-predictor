/**
 * Drive a conversation against the local database without Meta in the loop.
 *
 *   npm run simulate -- --business bella-hair "hi" "menu:book" "svc:<id>"
 *
 * Each argument is one inbound message. Anything containing a colon is treated
 * as a button/list selection id; everything else is free text. Outbound messages
 * are printed instead of sent, so this is also the fastest way to demo a flow.
 */
import { randomUUID } from "node:crypto";
import { handleInbound } from "../src/engine/router.js";
import { prisma } from "../src/lib/prisma.js";
import { buildAnswerer } from "../src/services/ai.js";
import type { WhatsAppClient } from "../src/whatsapp/client.js";
import type { InboundMessage, OutboundMessage } from "../src/whatsapp/types.js";

function render(message: OutboundMessage): string {
  if (message.kind === "text") return message.body;

  const header = message.header ? `[${message.header}]\n` : "";
  if (message.kind === "buttons") {
    const buttons = message.buttons.map((b) => `  ( ${b.title} ) -> ${b.id}`).join("\n");
    return `${header}${message.body}\n${buttons}`;
  }

  const rows = message.sections
    .flatMap((section) => [
      section.title ? `  -- ${section.title} --` : null,
      ...section.rows.map((row) => `  [${row.title}] -> ${row.id}${row.description ? `  (${row.description})` : ""}`),
    ])
    .filter(Boolean)
    .join("\n");
  return `${header}${message.body}\n${rows}`;
}

async function main() {
  const args = process.argv.slice(2);
  const slugIndex = args.indexOf("--business");
  const slug = slugIndex === -1 ? "bella-hair" : args[slugIndex + 1];
  const fromIndex = args.indexOf("--from");
  const from = fromIndex === -1 ? "27821234567" : args[fromIndex + 1];

  const inputs = args.filter(
    (arg, i) => !arg.startsWith("--") && args[i - 1] !== "--business" && args[i - 1] !== "--from",
  );

  const business = await prisma.business.findUnique({ where: { slug: slug! } });
  if (!business) throw new Error(`No business with slug "${slug}". Run: npm run seed`);

  const client: WhatsAppClient = {
    async send(to, message) {
      console.log(`\n\x1b[32m← bot → ${to}\x1b[0m\n${render(message)}`);
      return { waMessageId: `wamid.sim.${randomUUID()}` };
    },
  };

  const deps = {
    prisma,
    ai: buildAnswerer(process.env.AI_ENABLED !== "false", process.env.ANTHROPIC_API_KEY),
    clientFor: async () => client,
  };

  for (const input of inputs) {
    const isSelection = input.includes(":");
    console.log(`\n\x1b[36m→ customer:\x1b[0m ${input}`);

    const message: InboundMessage = {
      waMessageId: `wamid.sim.${randomUUID()}`,
      from: from!,
      phoneNumberId: business.phoneNumberId,
      profileName: "Sim Customer",
      timestamp: new Date(),
      kind: isSelection ? "selection" : "text",
      text: input,
      selectionId: isSelection ? input : undefined,
      raw: {},
    };

    const result = await handleInbound(deps, message);
    if (result.status !== "handled") console.log(`\x1b[33m[${result.status}]\x1b[0m`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
