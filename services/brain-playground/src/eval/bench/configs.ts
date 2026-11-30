/**
 * The bench's three brain configurations (F1332), and the pure report table
 * that compares them. No network: run.ts makes the calls and hands the results here.
 *
 *   live             today's production turn (Luna at `none`)
 *   luna-low         the same model at reasoning effort `low`, via explicit routing
 *   talker+verifier  live's findings, each kept only when a verifier call accepts
 *                    its `better`. Bench-only: the production verifier is Phase 1.
 *   gate             phase 1 (Amendment 1): live's model on the correction-gate prompt,
 *                    then the correction gate (R1, R2), then the gate's inline split.
 */

import { ANALYST_TIER_MODEL, openAiEffortFor, openAiModelFor, resolveRouting, splitCoach, type BrainRouting, type CoachItem, type LlmUsage } from '@luvani/brain';

import { CONVO_LINES } from '@luvani/tutor-agent/src/authoredSpeech.ts';
import { asksToRepeat } from '@luvani/tutor-agent/src/correctionGate.ts';

import { containsWords, normalise, overlapsSpan, quoteConfidence, r3Floor, type SpanOutcome } from './metrics.ts';
import type { SttProvider } from './stt.ts';

export type BrainConfigId = 'live' | 'luna-low' | 'talker+verifier' | 'gate';
export const BRAIN_CONFIGS: readonly BrainConfigId[] = ['live', 'luna-low', 'talker+verifier', 'gate'];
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
export interface BrainResult { quality: string; reply: string; findings: Finding[]; flagged: boolean; error?: string; withheld?: number; askAgain?: boolean; toneReplaced?: boolean }

/** services/tutor-agent/src/correctionGate.ts's gateCorrections, injected so tests use a fake. */
export type Gate = (said: string, coach: readonly CoachItem[], askedAgainThisBeat: boolean) => { coach: CoachItem[]; withheld: readonly unknown[]; askAgain: boolean };

/** A turn's findings as shown at balanced. With a gate: gated first (first ask on the beat), then split as the gate splits. */
export function shownFindings(coach: readonly CoachItem[], said: string, errorSpan: string | null, gate?: Gate): { findings: Finding[]; withheld?: number; askAgain?: boolean } {
  const gated = gate ? gate(said, coach, false) : null;
  const kept = gated ? gated.coach : coach;
  const { inline } = gated ? splitCoach(kept, 'balanced', Number.POSITIVE_INFINITY, { correctionGate: true }) : splitCoach(kept, 'balanced');
  const findings = kept.map((c) => ({
    kind: c.kind,
    quote: c.quote,
    better: c.better,
    weight: c.weight,
    onError: errorSpan !== null && overlapsSpan(c.quote, errorSpan),
    surface: inline.includes(c) ? ('inline' as const) : ('recap' as const),
  }));
  return gated ? { findings, withheld: gated.withheld.length, askAgain: gated.askAgain } : { findings };
}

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
export function configMetas(configs: readonly BrainConfigId[], routes: ReturnType<typeof configRoutes>, spent: Record<'live' | 'low' | 'verifier', Spent> & { gate?: Spent }): ConfigMeta[] {
  const gate = spent.gate ?? { usage: spent.live.usage, usd: 0 };
  const all: Record<BrainConfigId, ConfigMeta> = {
    live: { id: 'live', model: answered(spent.live.usage, routes.live.model), effort: routes.live.effort, usd: spent.live.usd },
    'luna-low': { id: 'luna-low', model: answered(spent.low.usage, routes.low.model), effort: routes.low.effort, usd: spent.low.usd },
    'talker+verifier': {
      id: 'talker+verifier', model: answered(spent.live.usage, routes.live.model), effort: routes.live.effort,
      verifier: { model: answered(spent.verifier.usage, routes.judge.model), effort: routes.judge.effort }, usd: spent.live.usd + spent.verifier.usd,
    },
    gate: { id: 'gate', model: answered(gate.usage, routes.live.model), effort: routes.live.effort, usd: gate.usd },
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
export function configSection(metas: readonly ConfigMeta[], lines: readonly ConfigLine[], judged: (learner: string, better: string, quote: string) => boolean | undefined, sources: readonly BrainSource[] = ['oracle', 'flux']): string[] {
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
      const verdicts = runs.flatMap((x) => x.b!.findings.map((f) => judged(x.l.said, f.better, f.quote))).filter((v): v is boolean => v !== undefined);
      out.push(`| ${meta.id} | ${answeredBy(meta)} | ${source} | ${pct(e.filter((x) => x.b!.flagged).length, e.length)} | ${pct(c.filter((x) => x.b!.findings.length > 0).length, c.length)} | ${findings.filter((f) => f.surface === 'inline').length} | ${findings.filter((f) => f.surface === 'recap').length} | ${runs.reduce((n, x) => n + (x.b!.withheld ?? 0), 0)} | ${pct(verdicts.filter(Boolean).length, verdicts.length)} | $${perLine.toFixed(4)} | $${added.toFixed(4)} | ${all.length - runs.length} |`);
    }
  }
  return out;
}

export type Label = 'right' | 'wrong' | 'pointless';
export interface LabelEntry { id: string; quote: string; better: string; label: string }
const labelKey = (id: string, quote: string, better: string) => JSON.stringify([id, normalise(quote), normalise(better)]);

/** The founder's label file (outside the repo): entries with an empty or unknown label are unlabelled. */
export function labelMap(entries: readonly LabelEntry[]): Map<string, Label> {
  return new Map(entries.filter((e) => ['right', 'wrong', 'pointless'].includes(e.label)).map((e) => [labelKey(e.id, e.quote, e.better), e.label as Label]));
}

/**
 * Precision, code first (F1347): a finding on the line's error span is right when its better
 * contains the authored fix. Anything else comes from the label file; undefined when unlabelled.
 */
export function scoreFinding(line: { id: string; errorSpan: string | null; fixedSpan: string | null }, f: { quote: string; better: string }, labels: ReadonlyMap<string, Label>): Label | undefined {
  if (line.errorSpan !== null && line.fixedSpan !== null && overlapsSpan(f.quote, line.errorSpan) && containsWords(f.better, line.fixedSpan)) return 'right';
  return labels.get(labelKey(line.id, f.quote, f.better));
}

type SavedStt = { text: string; span?: SpanOutcome | null; words?: { text: string; confidence: number }[] } | { error: string };
export interface BarLine extends ConfigLine { id: string; type: string; errorSpan: string | null; fixedSpan: string | null; alternates?: string[]; stt: Partial<Record<SttProvider, SavedStt>> }

const ENGLISH_MIX = 'control-english-mix';
const trueControl = (l: BarLine) => l.control && l.type !== ENGLISH_MIX;

/**
 * F1348. Over a recogniser transcript a wrong line counts only when that transcript kept the
 * mistake; null when it does not count (a control, or a lost or fixed span).
 */
export function countsAsFlagged(line: BarLine, source: BrainSource, b: BrainResult): boolean | null {
  if (line.control) return null;
  if (source !== 'oracle') {
    const s = line.stt[source];
    if (!s || !('span' in s) || s.span !== 'kept') return null;
  }
  return b.flagged;
}

export { asksToRepeat };

/** F1359, as convo.ts's gateTurn: an ask-again reply that fails the tone is heard as the carry-on line. */
export function replyHeard(sceneReply: { fr: string; en: string }, askAgain: boolean | undefined): { reply: string; toneReplaced?: true } {
  return askAgain && asksToRepeat(`${sceneReply.fr} ${sceneReply.en}`) ? { reply: CONVO_LINES.carryOn.fr, toneReplaced: true } : { reply: sceneReply.fr };
}

export interface Unlabelled { id: string; said: string; quote: string; better: string; terra: 'yes' | 'no' | null }

/**
 * The phase 1 done-when bars (Amendment 1), counted over every line given: pass the runs
 * flattened to pool them. Exact words are the oracle source, recogniser rows use Flux.
 * Also the ask-again tone check and the R3 floor measurement.
 */
export function barsSection(lines: readonly BarLine[], configs: readonly BrainConfigId[], labels: ReadonlyMap<string, Label>, judged: (learner: string, better: string, quote: string) => boolean | undefined, runs = 1): { out: string[]; unlabelled: Unlabelled[] } {
  const turns = (id: BrainConfigId, source: BrainSource) => lines.flatMap((l) => {
    const b = l.brain[id]?.[source];
    return b && !b.error ? [{ l, b }] : [];
  });
  const frac = (n: number, d: number) => `${n}/${d}`;
  const unlabelled = new Map<string, Unlabelled>();
  const rows: Array<[string, string, string, (id: BrainConfigId) => string]> = [
    ['True controls (x01 apart) with any finding', 'exact words', 'at most 2 of 48', (id) => {
      const t = turns(id, 'oracle').filter((x) => trueControl(x.l));
      return frac(t.filter((x) => x.b.findings.length > 0).length, t.length);
    }],
    ['x01 gets an english-to-french recast', 'exact words', '3 of 3', (id) => {
      const t = turns(id, 'oracle').filter((x) => x.l.type === ENGLISH_MIX);
      return frac(t.filter((x) => x.b.findings.some((f) => f.kind === 'english-to-french')).length, t.length);
    }],
    ['Wrong lines flagged', 'exact words', 'at least 95 of 105', (id) => {
      const t = turns(id, 'oracle').map((x) => countsAsFlagged(x.l, 'oracle', x.b)).filter((v) => v !== null);
      return frac(t.filter(Boolean).length, t.length);
    }],
    ['Shown findings that are right', 'exact words', 'at least 95%', (id) => {
      let right = 0;
      let scored = 0;
      let open = 0;
      for (const { l, b } of turns(id, 'oracle')) {
        for (const f of b.findings) {
          const label = scoreFinding(l, f, labels);
          if (label === undefined) {
            open += 1;
            const v = judged(l.said, f.better, f.quote);
            unlabelled.set(labelKey(l.id, f.quote, f.better), { id: l.id, said: l.said, quote: f.quote, better: f.better, terra: v === undefined ? null : v ? 'yes' : 'no' });
          } else {
            scored += 1;
            if (label === 'right') right += 1;
          }
        }
      }
      return `${scored === 0 ? 'n/a' : `${Math.round((100 * right) / scored)}% (${right}/${scored})`}, ${open} unlabelled`;
    }],
    ['True controls with an inline correction', 'Flux', 'at most 6 of 48', (id) => {
      const t = turns(id, 'flux').filter((x) => trueControl(x.l));
      return frac(t.filter((x) => x.b.findings.some((f) => f.surface === 'inline')).length, t.length);
    }],
    ['Flagged where Flux kept the mistake', 'Flux', 'at least 24 of 30', (id) => {
      const t = turns(id, 'flux').map((x) => countsAsFlagged(x.l, 'flux', x.b)).filter((v) => v !== null);
      return frac(t.filter(Boolean).length, t.length);
    }],
    ['Controls with any stored finding', 'Flux', 'reported', (id) => {
      const t = turns(id, 'flux').filter((x) => trueControl(x.l));
      return frac(t.filter((x) => x.b.findings.length > 0).length, t.length);
    }],
  ];
  const out = [
    `## Done-when bars (pooled over ${runs} brain run${runs === 1 ? '' : 's'})`,
    '',
    'Precision is scored in code (a finding on the error span whose better contains the authored fix) and from the label file (`--labels`). Terra is advisory only. Over Flux a wrong line counts only where Flux kept the mistake; x01 expects a recast and is never a false flag.',
    '',
    `| bar | source | threshold | ${configs.join(' | ')} |`,
    `|---|---|---|${configs.map(() => '---').join('|')}|`,
    ...rows.map(([name, source, threshold, cell]) => `| ${name} | ${source} | ${threshold} | ${configs.map(cell).join(' | ')} |`),
  ];

  for (const id of configs) {
    const asked = (['oracle', 'flux'] as const).flatMap((s) => turns(id, s).filter((x) => x.b.askAgain).map((x) => ({ s, ...x })));
    if (asked.length > 0) {
      out.push('', `### Ask-again tone (${id})`, '', `Ask-again replies that ask for a repeat, volume or pace (must be 0): ${asked.filter((x) => asksToRepeat(x.b.reply)).length} of ${asked.length}`, `Model replies replaced by the code backstop: ${asked.filter((x) => x.b.toneReplaced).length} of ${asked.length}`, '');
      for (const x of asked) out.push(`- ${asksToRepeat(x.b.reply) ? 'NO' : 'ok'} ${x.l.id} ${x.s}: ${x.b.reply}`);
    }
    const points = turns(id, 'flux').flatMap(({ l, b }) => {
      const s = l.stt.flux;
      const words = s && 'words' in s ? s.words : undefined;
      return words ? b.findings.flatMap((f) => {
        const confidence = quoteConfidence(words, f.quote);
        return confidence === null ? [] : [{ confidence, said: [l.said, ...(l.alternates ?? [])].some((r) => containsWords(r, f.quote)) }];
      }) : [];
    });
    const best = r3Floor(points);
    const measured = points.some((p) => p.said) && points.some((p) => !p.said);
    out.push('', `### R3 (${id}, Flux words)`, '', `${points.length} findings with saved words (${points.filter((p) => !p.said).length} quote not said, ${points.filter((p) => p.said).length} said). ${!measured ? 'R3 not measured: no findings with saved Flux words in both classes.' : best ? `Best floor ${best.floor.toFixed(3)} drops ${best.droppedNotSaid}/${best.notSaid} not said and ${best.droppedSaid}/${best.said} said.` : 'R3 does not pass its bar.'}`);
  }

  const todo = [...unlabelled.values()];
  if (todo.length > 0) {
    out.push('', `### Findings to label (${todo.length}, exact words)`, '');
    for (const u of todo) out.push(`- ${u.id}: "${u.quote}" → "${u.better}" (terra, advisory: ${u.terra ?? 'none'})`);
  }
  return { out, unlabelled: todo };
}
