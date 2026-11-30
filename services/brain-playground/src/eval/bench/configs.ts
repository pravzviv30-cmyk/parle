/**
 * The bench's three brain configurations (F1332), and the pure report table
 * that compares them. No network: run.ts makes the calls and hands the results here.
 *
 *   live             today's production turn (Luna at `none`)
 *   luna-low         the same model at reasoning effort `low`, via explicit routing
 *   talker+verifier  live's findings, each kept only when a verifier call accepts
 *                    its `better`. Bench-only: the production verifier is Phase 1.
 */

import { ANALYST_TIER_MODEL, openAiEffortFor, openAiModelFor, resolveRouting, type BrainRouting, type LlmUsage } from '@luvani/brain';

import type { SttProvider } from './stt.ts';

export type BrainConfigId = 'live' | 'luna-low' | 'talker+verifier';
export const BRAIN_CONFIGS: readonly BrainConfigId[] = ['live', 'luna-low', 'talker+verifier'];
export type BrainSource = 'oracle' | SttProvider;

/** Which transcripts feed the brain: `oracle` (the said line) and any provider that ran. Default oracle and flux. */
export function brainSources(arg: string | undefined, providers: readonly SttProvider[]): BrainSource[] {
  if (arg === undefined) return ['oracle', 'flux'];
  return arg.split(',').map((s) => s.trim()).map((s) => {
    if (s !== 'oracle' && !(providers as readonly string[]).includes(s)) throw new Error(`--brain-sources: "${s}" is not oracle or a provider that ran (${providers.join(', ')})`);
    return s as BrainSource;
  });
}

/** The text each source gives the brain for one line. A provider with no saved text (missing or errored) is left out. */
export function brainTexts(said: string, stt: Partial<Record<SttProvider, { text: string } | { error: string }>>, sources: readonly BrainSource[]): Partial<Record<BrainSource, string>> {
  const texts: Partial<Record<BrainSource, string>> = {};
  for (const s of sources) {
    if (s === 'oracle') texts.oracle = said;
    else {
      const entry = stt[s];
      if (entry && 'text' in entry) texts[s] = entry.text;
    }
  }
  return texts;
}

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

export interface ConfigLine { control: boolean; said: string; brain: Partial<Record<BrainConfigId, Partial<Record<BrainSource, BrainResult>>>> }

/** What a failed call records: its class and any HTTP status. API error text may echo a masked key. */
export function errorClass(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown';
  const status = (error as { status?: unknown }).status;
  return typeof status === 'number' ? `${error.name} ${status}` : error.name;
}

const answered = (usage: LlmUsage, fallback: string) => usage.model ?? (usage.inputTokens + usage.outputTokens === 0 ? `${fallback} (no calls)` : `${fallback} (unstamped)`);

/**
 * Model, effort and routing for each client, from the brain's own routing. luna-low
 * uses explicit routing, the existing path that sends the turn's effort as written.
 */
export function configRoutes(env: Record<string, string | undefined>) {
  const routing = resolveRouting(env);
  const liveModel = openAiModelFor('turn', env);
  const lowRouting: BrainRouting = { ...routing, turn: { ...routing.turn, effort: 'low' } };
  const lowModel = openAiModelFor('turn', env, { routing: lowRouting });
  const judgeRouting: BrainRouting = { ...routing, judge: { ...routing.judge, model: ANALYST_TIER_MODEL, effort: 'low' } };
  return {
    live: { model: liveModel, effort: openAiEffortFor('turn', liveModel, routing.turn.effort, ['low', 'medium', 'high'].includes(env.BRAIN_EFFORT ?? '')) ?? 'default' },
    low: { model: lowModel, effort: openAiEffortFor('turn', lowModel, 'low', true) ?? 'default', routing: lowRouting },
    judge: { model: openAiModelFor('judge', env, { routing: judgeRouting }), effort: 'low', routing: judgeRouting },
  };
}

type Spent = { usage: LlmUsage; usd: number };

/** Each configuration's meta, naming the model its usage was stamped with: what actually answered. */
export function configMetas(configs: readonly BrainConfigId[], routes: ReturnType<typeof configRoutes>, spent: Record<'live' | 'low' | 'verifier', Spent>): ConfigMeta[] {
  const all: Record<BrainConfigId, ConfigMeta> = {
    live: { id: 'live', model: answered(spent.live.usage, routes.live.model), effort: routes.live.effort, usd: spent.live.usd },
    'luna-low': { id: 'luna-low', model: answered(spent.low.usage, routes.low.model), effort: routes.low.effort, usd: spent.low.usd },
    'talker+verifier': {
      id: 'talker+verifier', model: answered(spent.live.usage, routes.live.model), effort: routes.live.effort,
      verifier: { model: answered(spent.verifier.usage, routes.judge.model), effort: routes.judge.effort }, usd: spent.live.usd + spent.verifier.usd,
    },
  };
  return configs.map((c) => all[c]);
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
 * judge's verdict on a (learner line, better) pair, undefined when it has none.
 */
export function configSection(metas: readonly ConfigMeta[], lines: readonly ConfigLine[], judged: (learner: string, better: string) => boolean | undefined, sources: readonly BrainSource[] = ['oracle', 'flux']): string[] {
  const live = metas.find((m) => m.id === 'live');
  const out = ['## Brain configurations', ''];
  for (const meta of metas) out.push(`- **${meta.id}**: ${answeredBy(meta)}.`);
  out.push(
    '',
    'Correction precision is advisory: the judge is gpt-5.6-terra, the same model family as the verifier, so it may agree with it more than a French speaker would.',
    '',
    '| config | answered by | source | error flagged | false flag on controls | inline | recap | withheld | correction precision (advisory) | $/line (all sources) | added $/line vs live | call errors |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
  );
  for (const meta of metas) {
    const perLine = lines.length === 0 ? 0 : meta.usd / lines.length;
    const added = live && lines.length > 0 ? (meta.usd - live.usd) / lines.length : 0;
    for (const source of sources) {
      const all = lines.map((l) => ({ l, b: l.brain[meta.id]?.[source] })).filter((x) => x.b !== undefined);
      if (all.length === 0) continue;
      const runs = all.filter((x) => !x.b!.error);
      const e = runs.filter((x) => !x.l.control);
      const c = runs.filter((x) => x.l.control);
      const findings = runs.flatMap((x) => x.b!.findings);
      const verdicts = runs.flatMap((x) => x.b!.findings.map((f) => judged(x.l.said, f.better))).filter((v): v is boolean => v !== undefined);
      out.push(`| ${meta.id} | ${answeredBy(meta)} | ${source} | ${pct(e.filter((x) => x.b!.flagged).length, e.length)} | ${pct(c.filter((x) => x.b!.findings.length > 0).length, c.length)} | ${findings.filter((f) => f.surface === 'inline').length} | ${findings.filter((f) => f.surface === 'recap').length} | ${runs.reduce((n, x) => n + (x.b!.withheld ?? 0), 0)} | ${pct(verdicts.filter(Boolean).length, verdicts.length)} | $${perLine.toFixed(4)} | $${added.toFixed(4)} | ${all.length - runs.length} |`);
    }
  }
  return out;
}
