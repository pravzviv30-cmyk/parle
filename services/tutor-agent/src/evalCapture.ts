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
import { realpathSync } from 'node:fs';
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { TurnStageTimes } from './timing.ts';

export interface EvalFinding {
  kind: string;
  quote: string;
  better: string;
  weight: string;
  /** Where the engine put it: in the turn, or held for the end card. */
  shown: 'inline' | 'recap';
}

export interface EvalTurnRecord {
  v: 1;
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
  /** One per final segment; null where the provider gave none. Null for typed turns. */
  sttConfidence: (number | null)[] | null;
  findings: EvalFinding[];
  quality: string | null;
  stages: TurnStageTimes | null;
  /** Filled by Phase 1's correction gate. */
  verdicts: never[];
}

export interface EvalCapture {
  /** Best-effort and async: never throws, never delays the turn. */
  append(record: EvalTurnRecord): void;
  /** Resolves when every queued line has been written or dropped. */
  flushed(): Promise<void>;
}

/** Mirrors services/brain-playground/src/eval/bench/paths.ts. */
export function insideAny(dir: string, roots: readonly string[]): boolean {
  const target = path.resolve(dir);
  return roots.some((root) => {
    const rel = path.relative(path.resolve(root), target);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  });
}

/** This checkout and the main checkout it shares a git store with. */
export function repoRoots(): string[] {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const git = (...args: string[]) => execFileSync('git', ['-C', here, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  const top = git('rev-parse', '--show-toplevel');
  const common = path.resolve(here, git('rev-parse', '--git-common-dir'));
  return [top, path.dirname(common)].map(real);
}

/** Follow links on the longest part of `p` that exists, so a link into a checkout is caught. */
function real(p: string): string {
  const rest: string[] = [];
  let at = path.resolve(p);
  for (;;) {
    try { return path.join(realpathSync(at), ...rest); } catch { /* not there yet */ }
    const parent = path.dirname(at);
    if (parent === at) return path.resolve(p);
    rest.unshift(path.basename(at));
    at = parent;
  }
}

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
  let roots: string[];
  try { roots = repoRoots(); } catch {
    log('[luvani:eval-capture] refused: could not find the checkout to keep out of; nothing is captured');
    return null;
  }
  const dir = real(raw);
  if (insideAny(dir, roots)) {
    log('[luvani:eval-capture] refused: the dir is inside a checkout; nothing is captured');
    return null;
  }
  log(`[luvani:eval-capture] writing turn records to ${dir}`);
  let warned = false;
  const failed = () => {
    if (!warned) { warned = true; try { log('[luvani:eval-capture] a write failed; the session carries on'); } catch { /* */ } }
  };
  let chain: Promise<void> = mkdir(dir, { recursive: true, mode: 0o700 }).then(() => {}, failed);
  return {
    append(record) {
      let line: string;
      try { line = JSON.stringify(record) + '\n'; } catch { return; }
      // The id is signed, but it still names a file, so nothing but id characters reaches the path.
      const file = path.join(dir, `${record.sessionId.replace(/[^A-Za-z0-9-]/g, '_')}.jsonl`);
      chain = chain.then(() => appendFile(file, line, { mode: 0o600 })).catch(failed);
    },
    flushed: () => chain,
  };
}
