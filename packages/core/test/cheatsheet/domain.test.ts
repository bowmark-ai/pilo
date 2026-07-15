import { describe, it, expect } from "vitest";
import { siteFromUrl } from "../../src/cheatsheet/domain.js";

describe("siteFromUrl", () => {
  it("returns the hostname for a normal https URL", () => {
    expect(siteFromUrl("https://news.ycombinator.com/news")).toBe("news.ycombinator.com");
  });

  it("strips a leading www.", () => {
    expect(siteFromUrl("https://www.example.com/path?q=1")).toBe("example.com");
  });

  it("lowercases the host", () => {
    expect(siteFromUrl("https://Docs.Stripe.COM/keys")).toBe("docs.stripe.com");
  });

  it("keeps non-www subdomains", () => {
    expect(siteFromUrl("https://boards.greenhouse.io/acme")).toBe("boards.greenhouse.io");
  });

  it("returns null for non-http(s) schemes", () => {
    expect(siteFromUrl("about:blank")).toBeNull();
    expect(siteFromUrl("data:text/html,hi")).toBeNull();
    expect(siteFromUrl("file:///tmp/x.html")).toBeNull();
    expect(siteFromUrl("chrome://settings")).toBeNull();
  });

  it("returns null for hosts without a dot (localhost, bare names)", () => {
    expect(siteFromUrl("http://localhost:3000/x")).toBeNull();
  });

  it("returns null for empty / unparseable / nullish input", () => {
    expect(siteFromUrl("")).toBeNull();
    expect(siteFromUrl(null)).toBeNull();
    expect(siteFromUrl(undefined)).toBeNull();
    expect(siteFromUrl("not a url")).toBeNull();
  });
});
