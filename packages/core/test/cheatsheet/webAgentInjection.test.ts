import { describe, it, expect, vi, afterEach } from "vitest";
import { WebAgent, type WebAgentOptions } from "../../src/webAgent.js";
import type { AriaBrowser } from "../../src/browser/ariaBrowser.js";
import type { LanguageModel } from "ai";
import type { CheatsheetEnvelope } from "../../src/cheatsheet/types.js";

// maybeInjectCheatsheet touches only agent state (task/messages/config), never
// the browser, so a bare stub browser is enough to construct the agent.
const mockProvider = { specificationVersion: "v1" } as unknown as LanguageModel;
const stubBrowser = {} as unknown as AriaBrowser;

function makeAgent(overrides: Partial<WebAgentOptions> = {}): any {
  const agent: any = new WebAgent(stubBrowser, {
    providerConfig: { model: mockProvider },
    ...overrides,
  });
  agent.task = "read the page";
  return agent;
}

function okResponse(envelope: CheatsheetEnvelope): Response {
  return { ok: true, json: async () => envelope } as unknown as Response;
}

const GUIDE: CheatsheetEnvelope = {
  status: "ok",
  ui_procedure: { procedure_name: "Guide", steps: [{ action: "read", description: "look" }] },
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("WebAgent cheatsheet injection", () => {
  it("does not fetch when the provider is 'none'", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "none" });
    await agent.maybeInjectCheatsheet("https://example.com/");
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(agent.messages).toHaveLength(0);
  });

  it("fetches and injects a wrapped guide on a new domain", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse(GUIDE));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "bowmark" });

    await agent.maybeInjectCheatsheet("https://news.ycombinator.com/");

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe("https://api.bowmark.ai/v1/ask");
    expect(JSON.parse(fetchSpy.mock.calls[0][1].body)).toEqual({
      site: "news.ycombinator.com",
      task: "read the page",
    });
    expect(agent.messages).toHaveLength(1);
    const content = agent.messages[0].content as string;
    expect(content).toContain("<EXTERNAL-CONTENT");
    expect(content).toContain('label="cheatsheet"');
    expect(content).toContain("Navigation guide for news.ycombinator.com");
  });

  it("uses a configured api url override", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse(GUIDE));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({
      cheatsheetProvider: "bowmark",
      cheatsheetApiUrl: "http://localhost:3000",
    });
    await agent.maybeInjectCheatsheet("https://example.com/");
    expect(fetchSpy.mock.calls[0][0]).toBe("http://localhost:3000/v1/ask");
  });

  it("only fetches once per domain", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse(GUIDE));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "bowmark" });
    await agent.maybeInjectCheatsheet("https://example.com/a");
    await agent.maybeInjectCheatsheet("https://example.com/b");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(agent.messages).toHaveLength(1);
  });

  it("re-fetches when the domain changes", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse(GUIDE));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "bowmark" });
    await agent.maybeInjectCheatsheet("https://a.com/");
    await agent.maybeInjectCheatsheet("https://b.com/");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(agent.messages).toHaveLength(2);
  });

  it("injects nothing on a provider miss and does not retry the domain", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse({ status: "site_not_supported" }));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "bowmark" });
    await agent.maybeInjectCheatsheet("https://example.com/");
    await agent.maybeInjectCheatsheet("https://example.com/other");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(agent.messages).toHaveLength(0);
  });

  it("injects nothing and never throws on a network failure", async () => {
    const fetchSpy = vi.fn().mockRejectedValue(new Error("ECONNRESET"));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "bowmark" });
    await expect(agent.maybeInjectCheatsheet("https://example.com/")).resolves.toBeUndefined();
    expect(agent.messages).toHaveLength(0);
  });

  it("skips non-http URLs without fetching or marking state", async () => {
    const fetchSpy = vi.fn().mockResolvedValue(okResponse(GUIDE));
    vi.stubGlobal("fetch", fetchSpy);
    const agent = makeAgent({ cheatsheetProvider: "bowmark" });
    await agent.maybeInjectCheatsheet("about:blank");
    expect(fetchSpy).not.toHaveBeenCalled();
    // A later real URL still triggers a fetch (state wasn't marked by the skip).
    await agent.maybeInjectCheatsheet("https://example.com/");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
