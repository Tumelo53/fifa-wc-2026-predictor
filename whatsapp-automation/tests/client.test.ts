import { describe, expect, it, vi } from "vitest";
import { CloudApiClient, LIMITS, clamp, renderMessage } from "../src/whatsapp/client.js";

describe("renderMessage", () => {
  it("renders text", () => {
    expect(renderMessage("27821234567", { kind: "text", body: "hello" })).toMatchObject({
      messaging_product: "whatsapp",
      to: "27821234567",
      type: "text",
      text: { body: "hello", preview_url: false },
    });
  });

  it("clamps over-long button titles and drops extra buttons", () => {
    const rendered = renderMessage("27821234567", {
      kind: "buttons",
      body: "pick",
      buttons: [
        { id: "a", title: "A title that is far too long for WhatsApp" },
        { id: "b", title: "B" },
        { id: "c", title: "C" },
        { id: "d", title: "D" },
      ],
    }) as { interactive: { action: { buttons: { reply: { title: string } }[] } } };

    const buttons = rendered.interactive.action.buttons;
    expect(buttons).toHaveLength(LIMITS.maxButtons);
    expect(buttons[0]?.reply.title.length).toBeLessThanOrEqual(LIMITS.buttonTitle);
  });

  it("caps list rows across sections, not per section", () => {
    const rows = (n: number, prefix: string) =>
      Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, title: `Row ${i}` }));

    const rendered = renderMessage("27821234567", {
      kind: "list",
      body: "browse",
      buttonLabel: "Open",
      sections: [
        { title: "One", rows: rows(7, "a") },
        { title: "Two", rows: rows(7, "b") },
      ],
    }) as { interactive: { action: { sections: { rows: unknown[] }[] } } };

    const total = rendered.interactive.action.sections.reduce((n, s) => n + s.rows.length, 0);
    expect(total).toBe(LIMITS.maxListRows);
  });

  it("adds an ellipsis when clamping", () => {
    expect(clamp("abcdefghij", 5)).toBe("abcd…");
    expect(clamp("  short  ", 20)).toBe("short");
  });
});

describe("CloudApiClient", () => {
  const options = { phoneNumberId: "PNID", accessToken: "tok", graphVersion: "v23.0" };

  it("returns the message id on success", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ messages: [{ id: "wamid.out" }] }),
    });

    const client = new CloudApiClient({ ...options, fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.send("278", { kind: "text", body: "hi" })).resolves.toEqual({
      waMessageId: "wamid.out",
    });

    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/v23.0/PNID/messages");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("does not retry a permanent error", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: { message: "Invalid parameter", code: 100 } }),
    });

    const client = new CloudApiClient({ ...options, fetchImpl: fetchImpl as unknown as typeof fetch });
    await expect(client.send("278", { kind: "text", body: "hi" })).rejects.toThrow("Invalid parameter");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("retries a throttling error then succeeds", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 429, json: async () => ({ error: { code: 4 } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ messages: [{ id: "wamid.ok" }] }) });

    const client = new CloudApiClient({
      ...options,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      maxAttempts: 2,
    });

    await expect(client.send("278", { kind: "text", body: "hi" })).resolves.toEqual({
      waMessageId: "wamid.ok",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
});
