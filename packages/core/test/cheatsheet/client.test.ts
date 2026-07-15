import { describe, it, expect, vi } from "vitest";
import { fetchCheatsheet } from "../../src/cheatsheet/client.js";
import type { CheatsheetEnvelope } from "../../src/cheatsheet/types.js";

function jsonResponse(body: unknown, ok = true): Response {
  return { ok, json: async () => body } as unknown as Response;
}

const OK_ENVELOPE: CheatsheetEnvelope = {
  status: "ok",
  ui_procedure: { procedure_name: "Do a thing", steps: [{ action: "read" }] },
};

describe("fetchCheatsheet", () => {
  it("POSTs {site, task} to <apiUrl>/v1/ask and returns the parsed envelope", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(OK_ENVELOPE));
    const result = await fetchCheatsheet({
      site: "example.com",
      task: "buy milk",
      apiUrl: "https://api.bowmark.ai",
      fetchImpl,
    });

    expect(result).toEqual(OK_ENVELOPE);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.bowmark.ai/v1/ask");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ site: "example.com", task: "buy milk" });
  });

  it("strips a trailing slash from the base URL", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(OK_ENVELOPE));
    await fetchCheatsheet({
      site: "example.com",
      task: "t",
      apiUrl: "https://api.bowmark.ai/",
      fetchImpl,
    });
    expect(fetchImpl.mock.calls[0][0]).toBe("https://api.bowmark.ai/v1/ask");
  });

  it("sends a Bearer auth header only when an apiKey is provided", async () => {
    const withKey = vi.fn().mockResolvedValue(jsonResponse(OK_ENVELOPE));
    await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      apiKey: "bmk_123",
      fetchImpl: withKey,
    });
    expect(withKey.mock.calls[0][1].headers.authorization).toBe("Bearer bmk_123");

    const noKey = vi.fn().mockResolvedValue(jsonResponse(OK_ENVELOPE));
    await fetchCheatsheet({ site: "s.com", task: "t", apiUrl: "https://h", fetchImpl: noKey });
    expect(noKey.mock.calls[0][1].headers.authorization).toBeUndefined();
  });

  it("returns a miss envelope (HTTP 200, non-ok status) verbatim", async () => {
    const miss: CheatsheetEnvelope = { status: "site_not_supported", error: { code: "x" } };
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse(miss));
    const result = await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      fetchImpl,
    });
    expect(result).toEqual(miss);
  });

  it("returns null on a non-2xx response (e.g. 503)", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ status: "ok" }, false));
    const result = await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      fetchImpl,
    });
    expect(result).toBeNull();
  });

  it("returns null on a network error / rejection (never throws)", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("ECONNRESET"));
    const result = await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      fetchImpl,
    });
    expect(result).toBeNull();
  });

  it("returns null on malformed JSON", async () => {
    const bad = {
      ok: true,
      json: async () => {
        throw new Error("bad json");
      },
    } as unknown as Response;
    const fetchImpl = vi.fn().mockResolvedValue(bad);
    const result = await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      fetchImpl,
    });
    expect(result).toBeNull();
  });

  it("returns null when the body has no string status", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(jsonResponse({ nope: 1 }));
    const result = await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      fetchImpl,
    });
    expect(result).toBeNull();
  });

  it("aborts and returns null when the request exceeds the timeout", async () => {
    // fetchImpl that rejects when its abort signal fires, like real fetch.
    const fetchImpl = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const result = await fetchCheatsheet({
      site: "s.com",
      task: "t",
      apiUrl: "https://h",
      timeoutMs: 5,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    expect(result).toBeNull();
  });
});
