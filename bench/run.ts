// Token benchmark: plain vs Jimmy rules block. Run outside the server (ADR 0001).
// Usage: node bench/run.ts [--backend cli|api] [--runs 3] [--model claude-sonnet-5-5] [--dry]
// cli (default): uses `claude -p`, so it runs on your Claude plan limits, no API key.
// api: needs ANTHROPIC_API_KEY.
import { writeFileSync, mkdtempSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RULES_BLOCK } from "../src/core/rules.ts";
import { PROMPTS } from "./prompts.ts";

const arg = (k: string, d: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1]! : d; };
const RUNS = Number(arg("--runs", "3"));
const MODEL = arg("--model", "claude-sonnet-5-5");
const DRY = process.argv.includes("--dry");
const BACKEND = arg("--backend", "cli");
const BASE_SYSTEM = "You are a helpful assistant.";
const CWD = mkdtempSync(join(tmpdir(), "jimmy-bench-")); // empty dir: no CLAUDE.md leaks in
const BASE = process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com";
const KEY = process.env.ANTHROPIC_API_KEY ?? "";

type Res = { inTok: number; outTok: number; text: string };

async function ask(prompt: string, system?: string): Promise<Res> {
  if (DRY) return { inTok: 10 + (system?.length ?? 0) / 4, outTok: 100, text: "- a\n- b\n\n| x | y |\n| - | - |" };
  if (BACKEND === "cli") {
    // Same bare setup for both arms; only the system prompt differs. Input counts include cache reads/writes.
    const a = ["-p", prompt, "--output-format", "json", "--model", MODEL, "--tools", "", "--strict-mcp-config", "--disable-slash-commands", "--setting-sources", "", "--system-prompt", system ? `${BASE_SYSTEM}\n\n${system}` : BASE_SYSTEM];
    const o = spawnSync("claude", a, { cwd: CWD, encoding: "utf8", timeout: 180000 });
    if (o.status !== 0) throw new Error(`claude exit ${o.status}`);
    const j = JSON.parse(o.stdout);
    const u = j.usage;
    return { inTok: u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0), outTok: u.output_tokens, text: j.result ?? "" };
  }
  const r = await fetch(`${BASE}/v1/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", "anthropic-version": "2023-06-01", "x-api-key": KEY },
    body: JSON.stringify({ model: MODEL, max_tokens: 4096, temperature: 1, ...(system ? { system } : {}), messages: [{ role: "user", content: prompt }] }),
  });
  if (!r.ok) throw new Error(`API ${r.status}`); // never log bodies or keys
  const j: any = await r.json();
  return { inTok: j.usage.input_tokens, outTok: j.usage.output_tokens, text: j.content.map((c: any) => c.text ?? "").join("") };
}

// Scannability metrics on the reply text (code fences removed).
function shape(text: string) {
  const t = text.replace(/```[\s\S]*?```/g, "");
  const lines = t.split("\n");
  const paras = t.split(/\n\s*\n/).filter((p) => p.trim() && !/^\s*([-*|#]|\d+\.)/.test(p.trim()));
  const longest = Math.max(0, ...paras.map((p) => (p.match(/[.!?](\s|$)/g) ?? []).length));
  return {
    words: t.split(/\s+/).filter(Boolean).length,
    bullets: lines.filter((l) => /^\s*([-*]|\d+\.)\s/.test(l)).length,
    tableRows: lines.filter((l) => /^\s*\|/.test(l)).length,
    mermaid: /```mermaid/.test(text) ? 1 : 0,
    longestParaSentences: longest,
  };
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const avg = (a: number[]) => (a.length ? sum(a) / a.length : 0);

const rows: any[] = [];
for (const p of PROMPTS) {
  const plain: Res[] = [], jim: Res[] = [];
  for (let i = 0; i < RUNS; i++) { plain.push(await ask(p.text)); jim.push(await ask(p.text, RULES_BLOCK)); }
  const sp = plain.map((r) => shape(r.text)), sj = jim.map((r) => shape(r.text));
  rows.push({
    id: p.id, kind: p.kind,
    inPlain: avg(plain.map((r) => r.inTok)), inJim: avg(jim.map((r) => r.inTok)),
    outPlain: avg(plain.map((r) => r.outTok)), outJim: avg(jim.map((r) => r.outTok)),
    wordsPlain: avg(sp.map((s) => s.words)), wordsJim: avg(sj.map((s) => s.words)),
    paraPlain: avg(sp.map((s) => s.longestParaSentences)), paraJim: avg(sj.map((s) => s.longestParaSentences)),
    structPlain: avg(sp.map((s) => s.bullets + s.tableRows + s.mermaid)), structJim: avg(sj.map((s) => s.bullets + s.tableRows + s.mermaid)),
  });
  console.error(`done ${p.id}`);
}

const f = (n: number) => Math.round(n).toString();
const pct = (a: number, b: number) => (a ? `${(((b - a) / a) * 100).toFixed(0)}%` : "n/a");
const tot = (k: string) => sum(rows.map((r) => r[k]));
let md = `# Token benchmark: plain vs Jimmy\n\nModel: \`${MODEL}\`. ${PROMPTS.length} prompts x ${RUNS} runs each, averaged.${DRY ? " **DRY RUN, fake numbers.**" : ""}\n\n`;
md += `| Prompt | Kind | Out plain | Out Jimmy | Out change | Longest para (sentences) plain / Jimmy |\n| :--- | :--- | ---: | ---: | ---: | :--- |\n`;
for (const r of rows) md += `| ${r.id} | ${r.kind} | ${f(r.outPlain)} | ${f(r.outJim)} | ${pct(r.outPlain, r.outJim)} | ${r.paraPlain.toFixed(1)} / ${r.paraJim.toFixed(1)} |\n`;
md += `\n## Totals\n\n| Metric | Plain | Jimmy | Change |\n| :--- | ---: | ---: | ---: |\n`;
md += `| Output tokens | ${f(tot("outPlain"))} | ${f(tot("outJim"))} | ${pct(tot("outPlain"), tot("outJim"))} |\n`;
md += `| Input tokens (includes rules block) | ${f(tot("inPlain"))} | ${f(tot("inJim"))} | ${pct(tot("inPlain"), tot("inJim"))} |\n`;
md += `| Input + output | ${f(tot("inPlain") + tot("outPlain"))} | ${f(tot("inJim") + tot("outJim"))} | ${pct(tot("inPlain") + tot("outPlain"), tot("inJim") + tot("outJim"))} |\n`;
md += `| Words per reply | ${f(avg(rows.map((r) => r.wordsPlain)))} | ${f(avg(rows.map((r) => r.wordsJim)))} | ${pct(avg(rows.map((r) => r.wordsPlain)), avg(rows.map((r) => r.wordsJim)))} |\n`;
md += `| Bullets + table rows + diagrams per reply | ${avg(rows.map((r) => r.structPlain)).toFixed(1)} | ${avg(rows.map((r) => r.structJim)).toFixed(1)} | |\n`;
writeFileSync(DRY ? "bench/results.dry.md" : "bench/results.md", md);
console.log(md);
