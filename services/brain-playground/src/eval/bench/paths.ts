/** Keeps the founder's audio, transcripts and reports out of every Luvani checkout. */

import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Follow links on the longest part of `p` that exists, so a link into a checkout is caught. */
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

/** macOS volumes are case-insensitive by default, so compare that way there. */
export function insideAny(dir: string, roots: readonly string[], caseInsensitive = process.platform === 'darwin'): boolean {
  const fold = (p: string) => (caseInsensitive ? real(p).toLowerCase() : real(p));
  const target = fold(dir);
  return roots.some((root) => {
    const rel = path.relative(fold(root), target);
    return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
  });
}

/** This checkout and the main checkout it shares a git store with. */
export function repoRoots(): string[] {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const git = (...args: string[]) => execFileSync('git', ['-C', here, ...args], { encoding: 'utf8' }).trim();
  const top = git('rev-parse', '--show-toplevel');
  const common = path.resolve(here, git('rev-parse', '--git-common-dir'));
  return [top, path.dirname(common)];
}

/** Exit with a message when `dir` is inside a checkout. */
export function refuseRepoDir(dir: string): void {
  if (insideAny(dir, repoRoots())) {
    console.error(`Refusing ${dir}: recordings and reports must stay outside the repo.`);
    process.exit(1);
  }
}
