import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import type { Env } from "../config/env.js";
import { encryptSecret, safeEqual } from "../lib/crypto.js";
import { prisma } from "../lib/prisma.js";

/**
 * Operator API used to onboard tenants and read their bookings and orders.
 * Auth is a single bearer token — enough for an internal tool, and the place to
 * swap in per-user auth when clients get their own dashboard logins.
 */
export function adminRouter(env: Env): Router {
  const router = Router();

  router.use((req: Request, res: Response, next: NextFunction) => {
    const header = req.header("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token || !safeEqual(token, env.ADMIN_API_KEY)) {
      res.status(401).json({ error: "unauthorized" });
      return;
    }
    next();
  });

  const businessSchema = z.object({
    name: z.string().min(1),
    slug: z.string().min(1).regex(/^[a-z0-9-]+$/, "lowercase letters, digits and dashes only"),
    phoneNumberId: z.string().min(1),
    wabaId: z.string().optional(),
    accessToken: z.string().min(1).optional(),
    timezone: z.string().default("Africa/Johannesburg"),
    greeting: z.string().optional(),
    handoffNumber: z.string().optional(),
    faqEnabled: z.boolean().default(true),
    bookingEnabled: z.boolean().default(true),
    orderingEnabled: z.boolean().default(true),
  });

  router.post(
    "/businesses",
    handle(async (req, res) => {
      const input = businessSchema.parse(req.body);
      const { accessToken, ...rest } = input;
      const accessTokenEnc = accessToken
        ? encryptSecret(accessToken, env.APP_ENCRYPTION_KEY)
        : undefined;

      const business = await prisma.business.upsert({
        where: { slug: input.slug },
        create: { ...rest, ...(accessTokenEnc ? { accessTokenEnc } : {}) },
        update: { ...rest, ...(accessTokenEnc ? { accessTokenEnc } : {}) },
      });

      res.status(201).json(redact(business));
    }),
  );

  router.get(
    "/businesses",
    handle(async (_req, res) => {
      const rows = await prisma.business.findMany({ orderBy: { name: "asc" } });
      res.json(rows.map(redact));
    }),
  );

  const faqSchema = z.object({
    question: z.string().min(1),
    answer: z.string().min(1),
    keywords: z.array(z.string()).default([]),
  });

  router.post(
    "/businesses/:id/faqs",
    handle(async (req, res) => {
      const input = z.array(faqSchema).min(1).parse(req.body);
      const businessId = await requireBusiness(req.params.id);
      const created = await prisma.faqEntry.createMany({
        data: input.map((entry) => ({ ...entry, businessId })),
      });
      res.status(201).json({ created: created.count });
    }),
  );

  const serviceSchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
    durationMin: z.number().int().positive(),
    priceCents: z.number().int().nonnegative().default(0),
  });

  router.post(
    "/businesses/:id/services",
    handle(async (req, res) => {
      const input = z.array(serviceSchema).min(1).parse(req.body);
      const businessId = await requireBusiness(req.params.id);
      const created = await prisma.service.createMany({
        data: input.map((service) => ({ ...service, businessId })),
      });
      res.status(201).json({ created: created.count });
    }),
  );

  const hoursSchema = z.array(
    z.object({
      dayOfWeek: z.number().int().min(0).max(6),
      openMinute: z.number().int().min(0).max(1440),
      closeMinute: z.number().int().min(0).max(1440),
    }),
  );

  router.put(
    "/businesses/:id/hours",
    handle(async (req, res) => {
      const input = hoursSchema.parse(req.body);
      for (const row of input) {
        if (row.closeMinute <= row.openMinute) {
          res.status(400).json({ error: `closeMinute must be after openMinute for day ${row.dayOfWeek}` });
          return;
        }
      }

      const businessId = await requireBusiness(req.params.id);
      await prisma.$transaction([
        prisma.businessHour.deleteMany({ where: { businessId } }),
        prisma.businessHour.createMany({ data: input.map((row) => ({ ...row, businessId })) }),
      ]);
      res.json({ days: input.length });
    }),
  );

  const productSchema = z.object({
    sku: z.string().min(1),
    name: z.string().min(1),
    description: z.string().optional(),
    priceCents: z.number().int().nonnegative(),
    stock: z.number().int().nonnegative().nullable().default(null),
  });

  router.post(
    "/businesses/:id/products",
    handle(async (req, res) => {
      const input = z.array(productSchema).min(1).parse(req.body);
      const businessId = await requireBusiness(req.params.id);
      const results = await prisma.$transaction(
        input.map((product) =>
          prisma.product.upsert({
            where: { businessId_sku: { businessId, sku: product.sku } },
            create: { ...product, businessId },
            update: product,
          }),
        ),
      );
      res.status(201).json({ upserted: results.length });
    }),
  );

  router.get(
    "/businesses/:id/bookings",
    handle(async (req, res) => {
      const businessId = await requireBusiness(req.params.id);
      const bookings = await prisma.booking.findMany({
        where: { businessId, startAt: { gte: new Date() } },
        orderBy: { startAt: "asc" },
        take: 200,
        include: { service: true, contact: true },
      });
      res.json(bookings);
    }),
  );

  router.get(
    "/businesses/:id/orders",
    handle(async (req, res) => {
      const businessId = await requireBusiness(req.params.id);
      const orders = await prisma.order.findMany({
        where: { businessId },
        orderBy: { createdAt: "desc" },
        take: 200,
        include: { items: true, contact: true },
      });
      res.json(orders);
    }),
  );

  return router;
}

/** Accepts either the cuid or the slug, so operators can use readable URLs. */
async function requireBusiness(idOrSlug: string | undefined): Promise<string> {
  if (!idOrSlug) throw new HttpError(400, "business id required");
  const business = await prisma.business.findFirst({
    where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    select: { id: true },
  });
  if (!business) throw new HttpError(404, "business not found");
  return business.id;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Handler = (req: Request, res: Response) => Promise<void>;

function handle(fn: Handler) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      if (error instanceof z.ZodError) {
        res.status(400).json({ error: "validation failed", issues: error.issues });
        return;
      }
      throw error;
    }
  };
}

/** Never return the encrypted token over the wire. */
function redact<T extends { accessTokenEnc?: string | null }>(business: T) {
  const { accessTokenEnc, ...rest } = business;
  return { ...rest, hasAccessToken: Boolean(accessTokenEnc) };
}
