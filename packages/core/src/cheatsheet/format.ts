/**
 * Render a cheatsheet envelope into a compact text block (browser-safe).
 *
 * The output is the INNER content only — the caller wraps it in an
 * `<EXTERNAL-CONTENT>` block (see promptSecurity) so the model treats it as
 * untrusted data. Returns "" for any envelope that carries no usable guidance
 * (miss statuses, or an "ok" envelope with no procedure/shortcut), and the
 * caller then injects nothing.
 */

import type { CheatsheetEnvelope, CheatsheetStep } from "./types.js";

export function renderCheatsheet(envelope: CheatsheetEnvelope | null, site: string): string {
  if (!envelope || envelope.status !== "ok") return "";

  const lines: string[] = [`Navigation guide for ${site} (from a cheatsheet provider):`];
  const headerCount = lines.length;

  const proc = envelope.ui_procedure;
  if (proc?.procedure_name) {
    const desc = proc.procedure_description ? ` — ${proc.procedure_description}` : "";
    lines.push(`Procedure: ${proc.procedure_name}${desc}`);
  }

  if (proc?.required_inputs?.length) {
    const inputs = proc.required_inputs
      .map((i) => i.name + (i.description ? ` (${i.description})` : ""))
      .join(", ");
    lines.push(`Required inputs: ${inputs}`);
  }

  if (envelope.shortcut?.template) {
    const slots = envelope.shortcut.parameters?.length
      ? ` [fill: ${envelope.shortcut.parameters.map((p) => p.name).join(", ")}]`
      : "";
    lines.push(
      `Shortcut URL (fill the {slots} from your task): ${envelope.shortcut.template}${slots}`,
    );
  }

  const steps = proc?.steps ?? [];
  if (steps.length) {
    lines.push("Steps:");
    steps.forEach((step, i) => lines.push(`${i + 1}. ${formatStep(step)}`));
  }

  if (proc?.verify_url_pattern) lines.push(`Done when the URL matches: ${proc.verify_url_pattern}`);
  if (proc?.verify_visible_element) {
    lines.push(`Done when this is visible: ${proc.verify_visible_element}`);
  }
  if (envelope.verify_more) {
    lines.push("This guide's confidence is low — do one cheap sanity check before relying on it.");
  }

  // Only the header line means there was no actual guidance to show.
  if (lines.length <= headerCount) return "";
  return lines.join("\n");
}

function formatStep(step: CheatsheetStep): string {
  const head: string[] = [];
  if (step.action) head.push(`[${step.action}]`);
  if (step.feature_name) head.push(step.feature_name);
  if (step.description) head.push(step.description);
  const main = head.join(" ").trim() || "(step)";

  const extra: string[] = [];
  if (step.url) extra.push(`url: ${step.url}`);
  if (step.locator) extra.push(`locator: ${step.locator}`);
  if (step.requires_user_input) extra.push("requires user input");
  if (step.irreversible) extra.push("irreversible");
  const notes = (step.mechanism_notes ?? []).map((n) => n.text).filter(Boolean);
  if (notes.length) extra.push(`note: ${notes.join("; ")}`);

  return extra.length ? `${main} (${extra.join("; ")})` : main;
}
