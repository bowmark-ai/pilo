import { describe, it, expect } from "vitest";
import { renderCheatsheet } from "../../src/cheatsheet/format.js";
import type { CheatsheetEnvelope } from "../../src/cheatsheet/types.js";

const SITE = "example.com";

describe("renderCheatsheet", () => {
  it("returns empty string for null / miss statuses", () => {
    expect(renderCheatsheet(null, SITE)).toBe("");
    expect(renderCheatsheet({ status: "site_not_supported" }, SITE)).toBe("");
    expect(renderCheatsheet({ status: "no_useful_data" }, SITE)).toBe("");
  });

  it("returns empty string for an 'ok' envelope carrying no guidance", () => {
    expect(renderCheatsheet({ status: "ok" }, SITE)).toBe("");
    expect(renderCheatsheet({ status: "ok", ui_procedure: {} }, SITE)).toBe("");
  });

  it("renders a procedure with named steps, locators, and mechanism notes", () => {
    const envelope: CheatsheetEnvelope = {
      status: "ok",
      ui_procedure: {
        procedure_name: "Search products",
        procedure_description: "Find items by keyword",
        required_inputs: [{ name: "query", description: "search text" }],
        steps: [
          {
            action: "use_feature",
            feature_name: "Search box",
            description: "Type the query",
            locator: "#search",
            mechanism_notes: [{ kind: "element_behavior", text: "autosubmits on Enter" }],
          },
          { action: "read", description: "Read the results list" },
        ],
        verify_url_pattern: "/search",
      },
    };
    const out = renderCheatsheet(envelope, SITE);
    expect(out).toContain("Navigation guide for example.com");
    expect(out).toContain("Procedure: Search products — Find items by keyword");
    expect(out).toContain("Required inputs: query (search text)");
    expect(out).toContain("1. [use_feature] Search box Type the query");
    expect(out).toContain("locator: #search");
    expect(out).toContain("note: autosubmits on Enter");
    expect(out).toContain("2. [read] Read the results list");
    expect(out).toContain("Done when the URL matches: /search");
  });

  it("renders a shortcut template with its slot names", () => {
    const out = renderCheatsheet(
      {
        status: "ok",
        shortcut: {
          template: "https://example.com/search?q={query}",
          parameters: [{ name: "query" }],
        },
      },
      SITE,
    );
    expect(out).toContain("Shortcut URL");
    expect(out).toContain("https://example.com/search?q={query}");
    expect(out).toContain("[fill: query]");
  });

  it("adds a low-confidence sanity-check note when verify_more is set", () => {
    const out = renderCheatsheet(
      { status: "ok", verify_more: true, shortcut: { template: "https://example.com/x" } },
      SITE,
    );
    expect(out).toContain("confidence is low");
  });
});
