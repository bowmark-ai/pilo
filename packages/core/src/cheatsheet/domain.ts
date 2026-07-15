/**
 * Derive the `site` key a cheatsheet provider is queried by (browser-safe).
 *
 * Providers key cheatsheets by registrable domain and normalise sub-domains /
 * `www` / scheme / port server-side, so we only need to hand them a bare
 * hostname. We deliberately do NOT pull in a public-suffix-list dependency to
 * fold to eTLD+1 here — the provider does that. The returned value is also used
 * as the per-domain de-dupe key so a guide is fetched once per host.
 */

/**
 * Extract the provider `site` key from a page URL.
 *
 * Returns the lowercased hostname with a leading `www.` stripped, or `null` for
 * non-http(s) URLs (about:, data:, file:, chrome:, etc.) and anything that
 * fails to parse — callers should skip the cheatsheet lookup on `null`.
 */
export function siteFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (!host || !host.includes(".")) return null;
  return host;
}
