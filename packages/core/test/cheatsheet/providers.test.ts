import { describe, it, expect } from "vitest";
import {
  resolveCheatsheetApiUrl,
  CHEATSHEET_PROVIDER_BASE_URLS,
} from "../../src/cheatsheet/providers.js";

describe("resolveCheatsheetApiUrl", () => {
  it("returns undefined for the 'none' provider", () => {
    expect(resolveCheatsheetApiUrl("none")).toBeUndefined();
    expect(resolveCheatsheetApiUrl("none", "https://override.example")).toBeUndefined();
  });

  it("returns the provider's default hosted endpoint when no override is given", () => {
    expect(resolveCheatsheetApiUrl("bowmark")).toBe("https://api.bowmark.ai");
    expect(resolveCheatsheetApiUrl("bowmark")).toBe(CHEATSHEET_PROVIDER_BASE_URLS.bowmark);
  });

  it("prefers an explicit override over the default", () => {
    expect(resolveCheatsheetApiUrl("bowmark", "http://localhost:3000")).toBe(
      "http://localhost:3000",
    );
  });

  it("ignores an empty-string override and falls back to the default", () => {
    expect(resolveCheatsheetApiUrl("bowmark", "")).toBe("https://api.bowmark.ai");
  });
});
