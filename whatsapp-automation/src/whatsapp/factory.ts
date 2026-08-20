import type { Business } from "@prisma/client";
import type { Env } from "../config/env.js";
import { decryptSecret } from "../lib/crypto.js";
import { CloudApiClient, type WhatsAppClient } from "./client.js";

/**
 * Resolve the send client for a tenant. Each business normally holds its own
 * Cloud API token; META_SYSTEM_USER_TOKEN is the shared fallback for tenants
 * onboarded under the agency's own system user.
 */
export function makeClientFactory(env: Env): (business: Business) => Promise<WhatsAppClient> {
  const cache = new Map<string, WhatsAppClient>();

  return async (business: Business): Promise<WhatsAppClient> => {
    const cacheKey = `${business.id}:${business.phoneNumberId}`;
    const cached = cache.get(cacheKey);
    if (cached) return cached;

    const accessToken = business.accessTokenEnc
      ? decryptSecret(business.accessTokenEnc, env.APP_ENCRYPTION_KEY)
      : env.META_SYSTEM_USER_TOKEN;

    if (!accessToken) {
      throw new Error(
        `No Cloud API access token for business ${business.slug}. ` +
          "Set one via the admin API or configure META_SYSTEM_USER_TOKEN.",
      );
    }

    const client = new CloudApiClient({
      phoneNumberId: business.phoneNumberId,
      accessToken,
      graphVersion: env.META_GRAPH_VERSION,
    });

    cache.set(cacheKey, client);
    return client;
  };
}
