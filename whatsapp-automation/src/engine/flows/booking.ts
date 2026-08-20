import { formatDay, formatSlot, utcToZonedParts, zonedWallTimeToUtc } from "../../lib/tz.js";
import {
  generateSlots,
  makeReference,
  upcomingOpenDays,
} from "../../services/booking.service.js";
import { formatMoney } from "../../services/order.service.js";
import type { OutboundSection } from "../../whatsapp/types.js";
import { Action, State, parseAction, type Flow, type FlowResult } from "../types.js";

const DAYS_OFFERED = 7;

/** Step 1 — which service? */
export const bookServiceFlow: Flow = async (ctx): Promise<FlowResult> => {
  const chosen = parseAction(ctx.message.selectionId, "svc");
  if (chosen) {
    return {
      replies: [],
      state: State.BookDay,
      context: { ...ctx.context, booking: { serviceId: chosen } },
    };
  }

  const services = await ctx.prisma.service.findMany({
    where: { businessId: ctx.business.id, active: true },
    orderBy: { name: "asc" },
    take: 10,
  });

  if (services.length === 0) {
    return {
      replies: [{ kind: "text", body: "We're not taking bookings through WhatsApp just yet." }],
      state: State.Menu,
      context: ctx.context,
    };
  }

  const rows: OutboundSection["rows"] = services.map((service) => ({
    id: Action.service(service.id),
    title: service.name,
    description: [
      `${service.durationMin} min`,
      service.priceCents > 0 ? formatMoney(service.priceCents) : null,
    ]
      .filter(Boolean)
      .join(" · "),
  }));

  return {
    replies: [
      {
        kind: "list",
        header: "Book an appointment",
        body: "Which service would you like?",
        buttonLabel: "See services",
        sections: [{ title: "Services", rows }],
      },
    ],
    state: State.BookService,
    context: ctx.context,
  };
};

/** Step 2 — which day? */
export const bookDayFlow: Flow = async (ctx): Promise<FlowResult> => {
  const serviceId = ctx.context.booking?.serviceId;
  if (!serviceId) return restart(ctx.context);

  const chosen = parseAction(ctx.message.selectionId, "day");
  if (chosen) {
    return {
      replies: [],
      state: State.BookSlot,
      context: { ...ctx.context, booking: { ...ctx.context.booking, day: chosen } },
    };
  }

  const hours = await ctx.prisma.businessHour.findMany({ where: { businessId: ctx.business.id } });
  if (hours.length === 0) {
    return {
      replies: [{ kind: "text", body: "Our opening hours aren't set up yet — please call us to book." }],
      state: State.Menu,
      context: ctx.context,
    };
  }

  const openDays = upcomingOpenDays(
    ctx.now,
    ctx.business.timezone,
    new Set(hours.map((h) => h.dayOfWeek)),
    DAYS_OFFERED,
  );

  const rows: OutboundSection["rows"] = openDays.map((day) => ({
    id: Action.day(isoDay(day.year, day.month, day.day)),
    title: formatDay(day.anchor, ctx.business.timezone),
  }));

  if (rows.length === 0) {
    return {
      replies: [{ kind: "text", body: "We don't have any open days coming up. Please try again later." }],
      state: State.Menu,
      context: ctx.context,
    };
  }

  return {
    replies: [
      {
        kind: "list",
        header: "Pick a day",
        body: "Which day suits you?",
        buttonLabel: "See days",
        sections: [{ title: "Next available", rows }],
      },
    ],
    state: State.BookDay,
    context: ctx.context,
  };
};

/** Step 3 — which time? */
export const bookSlotFlow: Flow = async (ctx): Promise<FlowResult> => {
  const booking = ctx.context.booking;
  if (!booking?.serviceId || !booking.day) return restart(ctx.context);

  const chosen = parseAction(ctx.message.selectionId, "slot");
  if (chosen) {
    return {
      replies: [],
      state: State.BookConfirm,
      context: { ...ctx.context, booking: { ...booking, startIso: chosen } },
    };
  }

  const slots = await availableSlots(ctx, booking.serviceId, booking.day);

  if (slots.length === 0) {
    return {
      replies: [
        { kind: "text", body: "That day is fully booked. Let's try another one." },
      ],
      state: State.BookDay,
      context: { ...ctx.context, booking: { serviceId: booking.serviceId } },
    };
  }

  const rows: OutboundSection["rows"] = slots.map((slot) => ({
    id: Action.slot(slot.toISOString()),
    title: formatSlot(slot, ctx.business.timezone).split(", ")[1] ?? slot.toISOString(),
  }));

  return {
    replies: [
      {
        kind: "list",
        header: "Pick a time",
        body: "Here's what's open. Times are local.",
        buttonLabel: "See times",
        sections: [{ title: "Available", rows }],
      },
    ],
    state: State.BookSlot,
    context: ctx.context,
  };
};

/** Step 4 — confirm and write the booking. */
export const bookConfirmFlow: Flow = async (ctx): Promise<FlowResult> => {
  const booking = ctx.context.booking;
  if (!booking?.serviceId || !booking.startIso) return restart(ctx.context);

  const service = await ctx.prisma.service.findFirst({
    where: { id: booking.serviceId, businessId: ctx.business.id },
  });
  if (!service) return restart(ctx.context);

  const startAt = new Date(booking.startIso);
  const endAt = new Date(startAt.getTime() + service.durationMin * 60_000);

  if (ctx.message.selectionId === Action.confirmNo || ctx.message.selectionId === Action.back) {
    return {
      replies: [{ kind: "text", body: "No problem — nothing booked." }],
      state: State.Menu,
      context: { ...ctx.context, booking: undefined },
    };
  }

  if (ctx.message.selectionId === Action.confirmYes) {
    // Re-check availability: someone may have taken the slot mid-conversation.
    const clash = await ctx.prisma.booking.findFirst({
      where: {
        businessId: ctx.business.id,
        status: "confirmed",
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
    });

    if (clash) {
      return {
        replies: [
          { kind: "text", body: "Someone just took that slot, sorry! Let's pick another time." },
        ],
        state: State.BookSlot,
        context: { ...ctx.context, booking: { serviceId: service.id, day: booking.day } },
      };
    }

    const created = await ctx.prisma.booking.create({
      data: {
        businessId: ctx.business.id,
        contactId: ctx.contact.id,
        serviceId: service.id,
        startAt,
        endAt,
        reference: makeReference("BK"),
        status: "confirmed",
      },
    });

    return {
      replies: [
        {
          kind: "text",
          body:
            `Booked! ✅\n\n*${service.name}*\n${formatSlot(startAt, ctx.business.timezone)}\n` +
            `Reference: *${created.reference}*\n\nSee you then. Reply 'menu' if you need anything else.`,
        },
      ],
      state: State.Menu,
      context: { ...ctx.context, booking: undefined },
    };
  }

  const price = service.priceCents > 0 ? `\nPrice: ${formatMoney(service.priceCents)}` : "";

  return {
    replies: [
      {
        kind: "buttons",
        header: "Confirm your booking",
        body:
          `*${service.name}*\n${formatSlot(startAt, ctx.business.timezone)}\n` +
          `Duration: ${service.durationMin} min${price}`,
        buttons: [
          { id: Action.confirmYes, title: "Confirm" },
          { id: Action.confirmNo, title: "Cancel" },
        ],
      },
    ],
    state: State.BookConfirm,
    context: ctx.context,
  };
};

async function availableSlots(
  ctx: Parameters<Flow>[0],
  serviceId: string,
  day: string,
): Promise<Date[]> {
  const service = await ctx.prisma.service.findFirst({
    where: { id: serviceId, businessId: ctx.business.id },
  });
  if (!service) return [];

  const [year, month, dayOfMonth] = day.split("-").map(Number);
  if (!year || !month || !dayOfMonth) return [];

  // Day boundaries in the tenant's zone, expressed as instants.
  const dayStart = zonedWallTimeToUtc(year, month, dayOfMonth, 0, ctx.business.timezone);
  const dayEnd = zonedWallTimeToUtc(year, month, dayOfMonth, 24 * 60, ctx.business.timezone);
  const dayOfWeek = utcToZonedParts(dayStart, ctx.business.timezone).dayOfWeek;

  const hours = await ctx.prisma.businessHour.findFirst({
    where: { businessId: ctx.business.id, dayOfWeek },
  });
  if (!hours) return [];

  const busy = await ctx.prisma.booking.findMany({
    where: {
      businessId: ctx.business.id,
      status: "confirmed",
      startAt: { lt: dayEnd },
      endAt: { gt: dayStart },
    },
    select: { startAt: true, endAt: true },
  });

  return generateSlots({
    year,
    month,
    day: dayOfMonth,
    timeZone: ctx.business.timezone,
    openMinute: hours.openMinute,
    closeMinute: hours.closeMinute,
    durationMin: service.durationMin,
    busy: busy.map((b) => ({ start: b.startAt, end: b.endAt })),
    now: ctx.now,
  }).slice(0, 10);
}

function isoDay(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function restart(context: Parameters<Flow>[0]["context"]): FlowResult {
  return {
    replies: [{ kind: "text", body: "Let's start that again." }],
    state: State.BookService,
    context: { ...context, booking: {} },
  };
}
