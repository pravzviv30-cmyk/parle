/**
 * Dev-only turn records for the accuracy bench (F1335). One JSON line per
 * learner turn, for the founder's own consented test sessions. No audio, no
 * account id, email or name: the signed session id names the file.
 *
 * Off unless LUVANI_EVAL_CAPTURE_DIR is set. Refuses production, anything but
 * local development (LUVANI_LOCAL_DEVELOPMENT=1), and any dir
 * inside a checkout of this repo, so transcripts can never be committed.
 */

import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TurnStageTimes } from './timing.ts';
import type { WithheldFinding } from './correctionGate.ts';
import type { RecognizedWord } from './recognitionConfidence.ts';

export interface EvalFinding {
  kind: string;
  quote: string;
  better: string;
  weight: string;
  /** Where the engine put it: in the turn, or held for the end card. */
  shown: 'inline' | 'recap';
}

export interface EvalTurnRecord {
  /** 2 since the correction gate (F1337) replaced the empty `verdicts`. */
  v: 2;
  at: string;
  sessionId: string;
  turn: number;
  kind: 'conversation';
  sceneId: string | null;
  cefr: string;
  rung: number;
  input: 'spoken' | 'typed';
  /** The recogniser's words before repair, spoken turns only. */
  heard: string | null;
  /** The words the brain was given. */
  transcript: string;
  /**
   * One per final segment; null where the provider gave none. Null for typed turns.
   * Segments the SDK dropped while the tutor spoke over the learner (overheard)
   * are not separable here, so they land in the next spoken turn's list.
   */
  sttConfidence: (number | null)[] | null;
  /** Each final segment's words with their confidence, parallel to `sttConfidence` (F1349). */
  sttWords: (readonly RecognizedWord[] | null)[] | null;
  /** The findings the brain gave that the gate kept. */
  findings: EvalFinding[];
  quality: string | null;
  /**
   * Written when the reply is dispatched, before its first audio, so `firstAudio`
   * is absent unless the reply already started from streamed fields.
   */
  stages: TurnStageTimes | null;
  /** What the correction gate withheld, each with its rule. Empty with the gate off. */
  withheld: WithheldFinding[];
  /** R2: this turn's blocking-error was the first on its beat, and the tutor asked again. */
  askAgain: boolean;
  /** R2: a second blocking-error on the beat, sent to the rescue. */
  rescue: boolean;
  /** F1352: a forced advance right after a withheld or blocking turn. Recorded with-help, but maybe misheard. */
  recogniserSuspect: boolean;
}

export interface EvalCapture {
  /** Best-effort and async: never throws, never delays the turn. */
  append(record: EvalTurnRecord): void;
  /** Resolves when every queued line has been written or dropped. */
  flushed(): Promise<void>;
}

/** Mirrors services/brain-playground/src/eval/bench/paths.ts. */
export function insideAny(dir: string, roots: readonly string[], platform: NodeJS.Platform = process.platform): boolean {
  // macOS volumes are case-insensitive by default, so /users/... is /Users/...
  const fold = (p: string) => (platform === 'darwin' ? p.toLowerCase() : p);
  const target = fold(path.resolve(dir));
  return roots.some((root) => {
    const rel = path.relative(fold(path.resolve(root)), target);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  });
}

let roots: readonly string[] | undefined;

/** This checkout and the main checkout it shares a git store with. Found once per process. */
export function repoRoots(): readonly string[] {
  if (roots) return roots;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const git = (...args: string[]) => execFileSync('git', ['-C', here, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const top = git('rev-parse', '--show-toplevel');
  const common = path.resolve(here, git('rev-parse', '--git-common-dir'));
  roots = Object.freeze([top, path.dirname(common)].map(real));
  return roots;
}

/**
 * Follow links on the longest part of `p` that exists, so a link into a checkout
 * is caught. `native` also returns the on-disk case.
 */
function real(p: string): string {
  const rest: string[] = [];
  let at = path.resolve(p);
  for (;;) {
    try { return path.join(realpathSync.native(at), ...rest); } catch { /* not there yet */ }
    const parent = path.dirname(at);
    if (parent === at) return path.resolve(p);
    rest.unshift(path.basename(at));
    at = parent;
  }
}

/** UNSIGNED_SESSION_ID in tutor.ts, matched here so this module stays free of the SDK. */
const UNSIGNED = /^00000000-0000-4000-8000-000000000000$/;

export function evalCaptureFromEnv(
  env: Record<string, string | undefined> = process.env,
  log: (line: string) => void = (line) => console.warn(line),
): EvalCapture | null {
  const raw = env.LUVANI_EVAL_CAPTURE_DIR;
  if (!raw) return null;
  if (env.NODE_ENV === 'production') {
    log('[luvani:eval-capture] refused: NODE_ENV is production; nothing is captured');
    return null;
  }
  if (env.LUVANI_LOCAL_DEVELOPMENT !== '1') {
    log('[luvani:eval-capture] refused: not local development (LUVANI_LOCAL_DEVELOPMENT is not 1); nothing is captured');
    return null;
  }
  let checkouts: readonly string[];
  try { checkouts = repoRoots(); } catch {
    log('[luvani:eval-capture] refused: could not find the checkout to keep out of; nothing is captured');
    return null;
  }
  const dir = real(raw);
  if (insideAny(dir, checkouts)) {
    log('[luvani:eval-capture] refused: the dir is inside a checkout; nothing is captured');
    return null;
  }
  log(`[luvani:eval-capture] writing turn records to ${dir}`);
  let warned = false;
  const failed = () => {
    if (!warned) { warned = true; try { log('[luvani:eval-capture] a write failed; the session carries on'); } catch { /* */ } }
  };
  // An unsigned local session always has the all-zero id (tutor.ts), so each
  // conversation gets its own file rather than one shared, restarting log.
  const unsignedSuffix = randomUUID().slice(0, 8);
  let chain: Promise<void> = mkdir(dir, { recursive: true, mode: 0o700 }).then(() => {}, failed);
  return {
    append(record) {
      let line: string;
      try { line = JSON.stringify(record) + '\n'; } catch { return; }
      // The id is signed, but it still names a file, so nothing but id characters reaches the path.
      const id = record.sessionId.replace(/[^A-Za-z0-9-]/g, '_');
      const file = path.join(dir, `${UNSIGNED.test(id) ? `${id}-${unsignedSuffix}` : id}.jsonl`);
      chain = chain.then(() => appendFile(file, line, { mode: 0o600 })).catch(failed);
    },
    flushed: () => chain,
  };
}
