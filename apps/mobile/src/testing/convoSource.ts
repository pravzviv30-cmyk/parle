/**
 * The conversation's source text for tests that pin it by regex. The room's
 * logic moved out of ConvoScreen into its controller (stage 6 S4a), so a pin
 * on that logic reads the controller and the screen together, in the order the
 * one file had them (the logic above the drawing), and a pin on the drawing
 * still reads the screen.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..');

/** One file under `src/`, as text. */
export function readSrc(path: string): string {
  return readFileSync(join(SRC, path), 'utf8');
}

/** The controller, then ConvoScreen.tsx, as one text. */
export function convoSource(): string {
  return ['useConvoController.ts', 'ConvoScreen.tsx'].map(readSrc).join('\n');
}
