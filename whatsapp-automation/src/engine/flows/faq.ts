import { matchFaq } from "../../services/faq.service.js";
import { Action, State, type Flow, type FlowResult } from "../types.js";

const HANDOFF_AFTER_MISSES = 2;

export const faqFlow: Flow = async (ctx): Promise<FlowResult> => {
  if (ctx.message.selectionId === Action.confirmYes) {
    return { replies: [], state: State.Handoff, context: ctx.context };
  }
  if (ctx.message.selectionId === Action.confirmNo || ctx.message.selectionId === Action.back) {
    return { replies: [], state: State.Menu, context: { ...ctx.context, faq: { misses: 0 } } };
  }

  const question = ctx.message.text.trim();
  if (question.length === 0) {
    return {
      replies: [{ kind: "text", body: "Type your question and I'll do my best to answer it." }],
      state: State.Faq,
      context: ctx.context,
    };
  }

  const entries = await ctx.prisma.faqEntry.findMany({
    where: { businessId: ctx.business.id, active: true },
    select: { id: true, question: true, answer: true, keywords: true },
  });

  const direct = matchFaq(entries, question);
  if (direct) {
    return {
      replies: [
        { kind: "text", body: direct.entry.answer },
        {
          kind: "buttons",
          body: "Anything else?",
          buttons: [
            { id: Action.back, title: "Main menu" },
            { id: Action.confirmYes, title: "Talk to a person" },
          ],
        },
      ],
      state: State.Faq,
      context: { ...ctx.context, faq: { misses: 0 } },
    };
  }

  const history = await recentTurns(ctx);
  const ai = await ctx.ai.answer({
    businessName: ctx.business.name,
    profile: ctx.business.greeting ?? undefined,
    faqs: entries.map((e) => ({ question: e.question, answer: e.answer })),
    question,
    history,
  });

  const misses = (ctx.context.faq?.misses ?? 0) + (ai?.grounded ? 0 : 1);

  if (ai?.grounded && !ai.suggest_handoff) {
    return {
      replies: [{ kind: "text", body: ai.answer }],
      state: State.Faq,
      context: { ...ctx.context, faq: { misses: 0 } },
    };
  }

  const body =
    ai?.answer ??
    "I don't have an answer for that one, but someone from our team can help.";

  if (misses >= HANDOFF_AFTER_MISSES || ai?.suggest_handoff) {
    return {
      replies: [
        { kind: "text", body },
        {
          kind: "buttons",
          body: "Would you like me to get someone from our team?",
          buttons: [
            { id: Action.confirmYes, title: "Yes please" },
            { id: Action.back, title: "Main menu" },
          ],
        },
      ],
      state: State.Faq,
      context: { ...ctx.context, faq: { misses } },
    };
  }

  return {
    replies: [{ kind: "text", body }],
    state: State.Faq,
    context: { ...ctx.context, faq: { misses } },
  };
};

/** Last few turns, oldest first, so follow-up questions keep their referent. */
async function recentTurns(ctx: Parameters<Flow>[0]) {
  const rows = await ctx.prisma.message.findMany({
    where: { conversationId: ctx.conversation.id, kind: { in: ["text", "selection"] } },
    orderBy: { createdAt: "desc" },
    take: 6,
    select: { direction: true, body: true },
  });

  return rows
    .reverse()
    .filter((row): row is { direction: string; body: string } => Boolean(row.body))
    .map((row) => ({
      role: row.direction === "in" ? ("user" as const) : ("assistant" as const),
      text: row.body,
    }));
}
