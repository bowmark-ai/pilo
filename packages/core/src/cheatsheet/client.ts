/**
 * Cheatsheet provider HTTP client (browser-safe: uses only global fetch).
 *
 * Calls the provider's `POST {apiUrl}/v1/ask` endpoint with `{ site, task }`.
 * The call is strictly best-effort: any failure (network error, timeout,
 * non-2xx, malformed JSON) resolves to `null` and never throws, so a slow or
 * down provider can never block or break the agent loop. Provider "misses"
 * (unknown site, no useful data) come back as HTTP 200 with a non-"ok"
 * `status`, which we return verbatim for the formatter to discard.
 */

import type { CheatsheetEnvelope } from "./types.js";

export interface FetchCheatsheetParams {
  /** Provider site key, e.g. a bare hostname like "news.ycombinator.com". */
  site: string;
  /** The user's task/intent, used by the provider to pick the right guide. */
  task: string;
  /** Provider API base URL, e.g. "https://api.bowmark.ai". */
  apiUrl: string;
  /** Optional API key (raises rate limits; anonymous works otherwise). */
  apiKey?: string;
  /** Abort the request after this many ms (default 8000). */
  timeoutMs?: number;
  /** Injectable fetch for testing; defaults to the global `fetch`. */
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 8000;

export async function fetchCheatsheet(
  params: FetchCheatsheetParams,
): Promise<CheatsheetEnvelope | null> {
  const { site, task, apiUrl, apiKey, timeoutMs = DEFAULT_TIMEOUT_MS } = params;
  const doFetch = params.fetchImpl ?? globalThis.fetch;
  if (typeof doFetch !== "function") return null;

  const endpoint = `${apiUrl.replace(/\/+$/, "")}/v1/ask`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = { "content-type": "application/json" };
    if (apiKey) headers["authorization"] = `Bearer ${apiKey}`;

    const res = await doFetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({ site, task }),
      signal: controller.signal,
    });

    // Non-2xx (e.g. 503 upstream failure) — treat as a miss, best-effort.
    if (!res.ok) return null;

    const envelope = (await res.json()) as CheatsheetEnvelope;
    if (!envelope || typeof envelope.status !== "string") return null;
    return envelope;
  } catch {
    // Network error, timeout/abort, or bad JSON — never block the agent.
    return null;
  } finally {
    clearTimeout(timer);
  }
}
