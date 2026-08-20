import { Router, type Request, type Response } from "express";
import type { Env } from "../config/env.js";
import { safeEqual } from "../lib/crypto.js";
import { log } from "../lib/logger.js";
import { handleInbound, type RouterDeps } from "../engine/router.js";
import { parseInboundMessages, parseStatuses } from "../whatsapp/parse.js";
import { verifySignature } from "../whatsapp/signature.js";
import type { WebhookPayload } from "../whatsapp/types.js";

/** Express stashes the unparsed body here so the HMAC can be checked. */
export interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

export function webhookRouter(env: Env, deps: RouterDeps): Router {
  const router = Router();

  // Meta's one-time subscription handshake.
  router.get("/", (req: Request, res: Response) => {
    const mode = String(req.query["hub.mode"] ?? "");
    const token = String(req.query["hub.verify_token"] ?? "");
    const challenge = String(req.query["hub.challenge"] ?? "");

    if (mode === "subscribe" && safeEqual(token, env.META_VERIFY_TOKEN)) {
      log.info("webhook verified");
      res.status(200).send(challenge);
      return;
    }

    log.warn("webhook verification rejected", { mode });
    res.sendStatus(403);
  });

  router.post("/", (req: RawBodyRequest, res: Response) => {
    const signature = req.header("x-hub-signature-256");

    if (!req.rawBody || !verifySignature(req.rawBody, signature, env.META_APP_SECRET)) {
      log.warn("webhook signature rejected");
      res.sendStatus(401);
      return;
    }

    // Meta retries anything slower than a few seconds, so acknowledge first and
    // do the work after. De-duplication in the router makes a retry harmless.
    res.sendStatus(200);

    const payload = req.body as WebhookPayload;
    void processPayload(deps, payload);
  });

  return router;
}

async function processPayload(deps: RouterDeps, payload: WebhookPayload): Promise<void> {
  for (const status of parseStatuses(payload)) {
    if (status.errors?.length) {
      log.warn("delivery error", { waMessageId: status.waMessageId, errors: status.errors });
    } else {
      log.debug("delivery status", { waMessageId: status.waMessageId, status: status.status });
    }
  }

  for (const message of parseInboundMessages(payload)) {
    try {
      const result = await handleInbound(deps, message);
      log.info("inbound handled", {
        status: result.status,
        businessId: result.businessId,
        kind: message.kind,
      });
    } catch (error) {
      log.error("inbound failed", {
        waMessageId: message.waMessageId,
        error: error instanceof Error ? error.stack : String(error),
      });
    }
  }
}
