/**
 * Cheatsheet provider types (browser-safe: no Node.js dependencies).
 *
 * A "cheatsheet" is a short, structured navigation guide for a website that a
 * provider returns for a given (site, task) pair. Pilo fetches one for each new
 * domain the agent visits and injects it into the agent's context as untrusted
 * external content, so the model has a head start on how the site works.
 *
 * The shape below is the consumer-facing subset of the Bowmark "envelope"
 * (https://api.bowmark.ai). Fields are intentionally permissive/optional so a
 * provider can omit anything and the formatter degrades gracefully.
 */

/** Status of a cheatsheet lookup. Only "ok" carries usable guidance. */
export type CheatsheetStatus =
  | "ok"
  | "site_not_supported"
  | "ambiguous_scope"
  | "no_useful_data"
  | "synth_invalid"
  | "rate_limited"
  | (string & {});

/** A single navigation step within a procedure. */
export interface CheatsheetStep {
  /** e.g. "use_feature" | "navigate" | "fill" | "read" */
  action?: string;
  feature_name?: string;
  /** Free-text prose describing what to do. */
  description?: string;
  /** Selector / element hint, if any. */
  locator?: string;
  /** Target URL, if the step is a navigation. */
  url?: string;
  mechanism_notes?: Array<{ kind?: string; text?: string }>;
  requires_user_input?: boolean;
  irreversible?: boolean;
  precondition?: string;
}

/** A parameterised deep-link the agent can fill from its own task. */
export interface CheatsheetShortcut {
  /** e.g. "https://site/search?q={query}" */
  template: string;
  parameters?: Array<{ name: string; description?: string; format?: string }>;
}

/** A named, ordered navigation procedure. */
export interface CheatsheetProcedure {
  procedure_name?: string;
  procedure_description?: string;
  required_inputs?: Array<{ name: string; description?: string; feature_ref?: string }>;
  steps?: CheatsheetStep[];
  verify_url_pattern?: string;
  verify_visible_element?: string;
}

/** The provider response envelope. */
export interface CheatsheetEnvelope {
  /** Present on hits; absent on misses. */
  id?: string;
  status: CheatsheetStatus;
  variants_assumed?: Record<string, unknown>;
  shortcut?: CheatsheetShortcut;
  ui_procedure?: CheatsheetProcedure;
  /** Set when the provider's confidence is low; agent should sanity-check. */
  verify_more?: boolean;
  provenance?: { confidence?: number };
  error?: { code?: string; message?: string };
}
