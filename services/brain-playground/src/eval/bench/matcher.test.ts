import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { matchAcceptable, type LessonTurn } from '@luvani/core';

interface Line { id: string; type: string; said: string; target: string; errorSpan: string | null }

const lines: Line[] = JSON.parse(readFileSync(new URL('./lines.json', import.meta.url), 'utf8')).lines;

// Counts on the oracle text (F1333, F1342); neither may rise. Lenient is rungs 1-2,
// strict (small words and word order required) is rungs 3-4.
// 17 of the original 35, plus g07 and g08 (phase 1 gender lines, accepted on the typo rule).
const FALSE_ACCEPT_CEILING = 19;
const STRICT_FALSE_ACCEPT_CEILING = 2;

test("the matcher's false-accept rate on the bench's wrong lines stays at or under the pinned ceiling", () => {
  const accepts = (line: Line) => matchAcceptable({ target: line.target, accepts: [], options: [] } as unknown as LessonTurn, line.said).accepted;
  // Controls are every line with no deliberate mistake: control, control-colloquial and control-english-mix.
  const controls = lines.filter((l) => l.errorSpan === null);
  const wrong = lines.filter((l) => l.errorSpan !== null);
  assert.deepEqual([wrong.length, controls.length], [37, 17]);
  assert.ok(controls.every((l) => l.type.startsWith('control')));

  const falseAccepts = wrong.filter(accepts).map((l) => l.id);
  const falseRejects = controls.filter((l) => !accepts(l)).map((l) => l.id);
  assert.ok(falseAccepts.length <= FALSE_ACCEPT_CEILING, `false accepts ${falseAccepts.length} > ${FALSE_ACCEPT_CEILING}: ${falseAccepts.join(', ')}`);
  assert.deepEqual(falseRejects, []);

  // Strict (rungs 3 and 4): every control is still accepted outright. A near miss on a correct
  // line would hold the learner's rung, so it counts as a false reject here.
  const strict = (line: Line) => matchAcceptable({ target: line.target, accepts: [], options: [] } as unknown as LessonTurn, line.said, { strict: true });
  const strictFalseAccepts = wrong.filter((l) => strict(l).accepted).map((l) => l.id);
  const strictFalseRejects = controls.filter((l) => !strict(l).accepted).map((l) => l.id);
  assert.ok(strictFalseAccepts.length <= STRICT_FALSE_ACCEPT_CEILING, `strict false accepts ${strictFalseAccepts.length} > ${STRICT_FALSE_ACCEPT_CEILING}: ${strictFalseAccepts.join(', ')}`);
  assert.deepEqual(strictFalseRejects, []);
});
