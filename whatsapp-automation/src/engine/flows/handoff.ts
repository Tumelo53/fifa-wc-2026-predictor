import { State, type Flow, type FlowResult } from "../types.js";

/** How long the bot stays quiet once a human is looping in. */
export const HANDOFF_MINUTES = 60;

export const handoffFlow: Flow = async (ctx): Promise<FlowResult> => {
  const until = new Date(ctx.now.getTime() + HANDOFF_MINUTES * 60_000);

  return {
    replies: [
      {
        kind: "text",
        body:
          "Sure — I've let the team know and someone will reply here shortly. " +
          "I'll stay out of the way until they do.",
      },
    ],
    state: State.Handoff,
    context: ctx.context,
    handoffUntil: until,
  };
};
