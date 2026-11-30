import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { matchAcceptable, type LessonTurn } from '@luvani/core';

interface Line { id: string; type: string; said: string; target: string; errorSpan: string | null }

const lines: Line[] = JSON.parse(readFileSync(new URL('./lines.json', import.meta.url), 'utf8')).lines;

// Today's count on the oracle text (F1333). Phase 2 tightens the matcher at
// rungs 3-4 and lowers this ceiling; it must never rise.
const FALSE_ACCEPT_CEILING = 17;

test("the matcher's false-accept rate on the bench's wrong lines stays at or under the pinned ceiling", () => {
  const accepts = (line: Line) => matchAcceptable({ target: line.target, accepts: [], options: [] } as unknown as LessonTurn, line.said).accepted;
  // Controls are every line with no deliberate mistake: control, control-colloquial and control-english-mix.
  const controls = lines.filter((l) => l.errorSpan === null);
  const wrong = lines.filter((l) => l.errorSpan !== null);
  assert.deepEqual([wrong.length, controls.length], [35, 17]);
  assert.ok(controls.every((l) => l.type.startsWith('control')));

  const falseAccepts = wrong.filter(accepts).map((l) => l.id);
  const falseRejects = controls.filter((l) => !accepts(l)).map((l) => l.id);
  assert.ok(falseAccepts.length <= FALSE_ACCEPT_CEILING, `false accepts ${falseAccepts.length} > ${FALSE_ACCEPT_CEILING}: ${falseAccepts.join(', ')}`);
  assert.deepEqual(falseRejects, []);
});
