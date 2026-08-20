import express, { type NextFunction, type Request, type Response } from "express";
import { loadEnv } from "./config/env.js";
import { log } from "./lib/logger.js";
import { prisma } from "./lib/prisma.js";
import { adminRouter } from "./routes/admin.js";
import { webhookRouter, type RawBodyRequest } from "./routes/webhook.js";
import { buildAnswerer } from "./services/ai.js";
import { makeClientFactory } from "./whatsapp/factory.js";

const env = loadEnv();

export const app = express();

app.disable("x-powered-by");

// Keep the raw bytes: the webhook HMAC is computed over exactly what Meta sent.
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      (req as RawBodyRequest).rawBody = Buffer.from(buf);
    },
  }),
);

app.get("/health", async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", uptime: process.uptime() });
  } catch {
    res.status(503).json({ status: "degraded", database: "unreachable" });
  }
});

app.use(
  "/webhook",
  webhookRouter(env, {
    prisma,
    ai: buildAnswerer(env.AI_ENABLED, env.ANTHROPIC_API_KEY),
    clientFor: makeClientFactory(env),
  }),
);

app.use("/admin", adminRouter(env));

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  log.error("unhandled request error", { error: error.stack ?? error.message });
  res.status(500).json({ error: "internal error" });
});

const server = app.listen(env.PORT, () => {
  log.info("listening", { port: env.PORT, env: env.NODE_ENV });
});

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    log.info("shutting down", { signal });
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
  });
}
