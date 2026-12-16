// The product: the rules block and the four scaffold templates.
// Served as data. Never executed. Keep names stable (tool list must not change mid-session).

export const RULES_BLOCK = `## Output Format Rules (AuADHD-friendly)
- Never write paragraphs longer than 2 sentences.
- Prefer bullet lists, compact tables, and Mermaid diagrams (\`flowchart\` or \`sequenceDiagram\`) over prose explanations.
- Put file paths and symbols in **bold code** (\`**src/index.ts**\`).
- Separate distinct sections with \`---\`.
- Do not dump full unchanged files when a short diff or targeted snippet works.
- End implementation turns with a single concrete hands-on check I can run or test right now.
- Offer at most 2-3 choices, with a clear default recommendation.
- Never use an unexplained term. First use of jargon (e.g. "alias", "fast-forward"): define it in one plain sentence plus a before/after example.
- Ask yes/no questions as a short table: option, what happens, default. Never ask an open question when a default exists.
- Keep rationale ("why") to one bullet. Keep the "how" as numbered steps.
- Before code, show a Mermaid diagram or an ASCII pipeline (\`A -> B -> C\`) whenever data moves across stages or tools.
- Multi-step builds: give ONE step at a time using the step-gate format, then stop and wait for "next".
- Pick the matching scaffold: spec/design -> \`delta_spec\`; multi-step build -> \`step_gate\`; tracking parts -> \`state_table\`; failures -> \`debug_report\`.
`;

export type Template = { title: string; use_when: string; body: string };

export const TEMPLATES: Record<string, Template> = {
  delta_spec: {
    title: "TL;DR + Delta + Action spec",
    use_when: "Feature design, debugging, architecture decisions.",
    body: `### Goal
One-line summary of what this solves.

### Visual Flow
\`\`\`mermaid
flowchart LR
  Input --> Guardrail --> Handler --> Output
\`\`\`

### Changes (Delta)
* **\`src/auth/token.ts\`** — Add expiry check before refresh call.
* **\`src/routes/login.ts\`** — Return \`401\` on invalid payload shape.

### Do Next (Hands-On)
1. Run the failing test to see the current failure.
2. Apply the snippet, then re-run the same test.
`,
  },
  step_gate: {
    title: "Step-gate execution",
    use_when: "Multi-step builds. One small step, one check, then stop.",
    body: `[STEP 1 / 4] — Create schema & types
* **File:** **\`src/types/workflow.ts\`**
* **Why:** Locks field names before wiring orchestration logic.
* **Verify:** TypeScript compiles with zero errors in that file.
* **Pause:** Reply "next" when verified, or tell me what to adjust.
`,
  },
  state_table: {
    title: "Compact state table",
    use_when: "Tracking services, endpoints, env vars or edge cases across files.",
    body: `| Component | Status | Key Constraint |
| :--- | :--- | :--- |
| Queue worker | Ready | Idempotent on duplicate \`job_id\` |
| Webhook route | Needs edit | Verify HMAC header before parsing |
| Retry policy | Blocked | Waiting on rate-limit cap decision |
`,
  },
  debug_report: {
    title: "Visual-first debug report",
    use_when: "Something broke. Root cause plus fix without prose hunting.",
    body: `### Symptom vs. Actual
* **Expected:** \`200 OK\` with normalized item list.
* **Actual:** \`500\` when \`tags\` is \`null\`.

### Failure Path
\`Request\` ──▶ \`normalizeTags(null)\` ──▶ ❌ \`TypeError: Cannot read properties of null\`

### Minimal Fix
* Only touch **\`normalizeTags()\`** to default \`null\` / \`undefined\` to \`[]\`.
`,
  },
};

export const TEMPLATE_NAMES = Object.keys(TEMPLATES);
