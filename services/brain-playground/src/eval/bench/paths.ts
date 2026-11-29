/** Keeps the founder's audio, transcripts and reports out of every Luvani checkout. */

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
