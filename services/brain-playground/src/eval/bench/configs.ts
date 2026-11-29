/**
 * The bench's three brain configurations (F1332), and the pure report table
 * that compares them. No network: run.ts makes the calls and hands the results here.
 *
 *   live             today's production turn (Luna at `none`)
 *   luna-low         the same model at reasoning effort `low`, via explicit routing
 *   talker+verifier  live's findings, each kept only when a verifier call accepts
 *                    its `better`. Bench-only: the production verifier is Phase 1.
 */

export type BrainConfigId = 'live' | 'luna-low' | 'talker+verifier';
export const BRAIN_CONFIGS: readonly BrainConfigId[] = ['live', 'luna-low', 'talker+verifier'];
export type BrainSource = 'oracle' | 'flux';

export interface Finding { kind: string; quote: string; better: string; weight: string; onError: boolean; surface: 'inline' | 'recap' }
export interface BrainResult { quality: string; reply: string; findings: Finding[]; flagged: boolean; error?: string; withheld?: number }

/** What answered one configuration, as the API reported it, and what it cost in total. */
export interface ConfigMeta {
  id: BrainConfigId;
  model: string;
  effort: string;
  verifier?: { model: string; effort: string };
  usd: number;
}

export interface ConfigLine { control: boolean; brain: Partial<Record<BrainConfigId, Partial<Record<BrainSource, BrainResult>>>> }

/** What a failed call records: its class and any HTTP status. API error text may echo a masked key. */
export function errorClass(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown';
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' ? `${error.name} ${status}` : error.name;
}

export function answeredBy(meta: ConfigMeta): string {
  return `${meta.model} at ${meta.effort}${meta.verifier ? `, verifier ${meta.verifier.model} at ${meta.verifier.effort}` : ''}`;
}

/** Keeps only the findings the verifier accepted. No verdict withholds the finding (fails closed). */
export function verifyFindings(result: BrainResult, accepted: (finding: Finding) => boolean): BrainResult {
  if (result.error) return result;
  const findings = result.findings.filter(accepted);
  return { ...result, findings, flagged: findings.some((f) => f.onError), withheld: result.findings.length - findings.length };
}

const pct = (n: number, d: number) => (d === 0 ? 'n/a' : `${Math.round((100 * n) / d)}% (${n}/${d})`);

/**
 * The configuration section of report.md. `judged` is the advisory terra
 * judge's verdict on a `better`, undefined when it has none.
 */
export function configSection(metas: readonly ConfigMeta[], lines: readonly ConfigLine[], judged: (better: string) => boolean | undefined): string[] {
  const live = metas.find((m) => m.id === 'live');
  const out = ['## Brain configurations', ''];
  for (const meta of metas) out.push(`- **${meta.id}**: ${answeredBy(meta)}.`);
  out.push(
    '',
    'Correction precision is advisory: the judge is gpt-5.6-terra, the same model family as the verifier, so it may agree with it more than a French speaker would.',
    '',
    '| config | answered by | source | error flagged | false flag on controls | inline | recap | withheld | correction precision (advisory) | $/line (both sources) | added $/line vs live | call errors |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
  );
  for (const meta of metas) {
    const perLine = lines.length === 0 ? 0 : meta.usd / lines.length;
    const added = live && lines.length > 0 ? (meta.usd - live.usd) / lines.length : 0;
    for (const source of ['oracle', 'flux'] as const) {
      const all = lines.map((l) => ({ l, b: l.brain[meta.id]?.[source] })).filter((x) => x.b !== undefined);
      if (all.length === 0) continue;
      const runs = all.filter((x) => !x.b!.error);
      const e = runs.filter((x) => !x.l.control);
      const c = runs.filter((x) => x.l.control);
      const findings = runs.flatMap((x) => x.b!.findings);
      const verdicts = findings.map((f) => judged(f.better)).filter((v): v is boolean => v !== undefined);
      out.push(`| ${meta.id} | ${answeredBy(meta)} | ${source} | ${pct(e.filter((x) => x.b!.flagged).length, e.length)} | ${pct(c.filter((x) => x.b!.findings.length > 0).length, c.length)} | ${findings.filter((f) => f.surface === 'inline').length} | ${findings.filter((f) => f.surface === 'recap').length} | ${runs.reduce((n, x) => n + (x.b!.withheld ?? 0), 0)} | ${pct(verdicts.filter(Boolean).length, verdicts.length)} | $${perLine.toFixed(4)} | $${added.toFixed(4)} | ${all.length - runs.length} |`);
    }
  }
  return out;
}
