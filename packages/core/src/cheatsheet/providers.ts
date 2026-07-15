/**
 * Cheatsheet provider registry (browser-safe: no Node.js dependencies).
 *
 * Maps a provider name to its default hosted API base URL. A caller can always
 * override the base URL via config (`cheatsheet_api_url`); this is only the
 * fallback when none is supplied.
 */

import type { CheatsheetProviderName } from "../config/defaults.js";

/** Default hosted endpoint for each provider (excluding "none"). */
export const CHEATSHEET_PROVIDER_BASE_URLS: Partial<Record<CheatsheetProviderName, string>> = {
  bowmark: "https://api.bowmark.ai",
};

/**
 * Resolve the API base URL for a provider, preferring an explicit override.
 * Returns `undefined` for "none" or an unknown provider with no override.
 */
export function resolveCheatsheetApiUrl(
  provider: CheatsheetProviderName,
  override?: string,
): string | undefined {
  if (provider === "none") return undefined;
  return override || CHEATSHEET_PROVIDER_BASE_URLS[provider];
}
