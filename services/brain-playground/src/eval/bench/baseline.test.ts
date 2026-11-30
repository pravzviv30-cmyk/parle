// F1345: the founder's baseline numbers are recorded in docs/changes/accuracy-bench.md.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { BRAIN_CONFIGS } from './configs.ts';

const doc = readFileSync(new URL('../../../../../docs/changes/accuracy-bench.md', import.meta.url), 'utf8');

test("the accuracy bench baseline table is filled in from the founder's recordings", () => {
  const section = doc.split(/^## /m).find((s) => s.startsWith('Baseline'));
  assert.ok(section, 'a "## Baseline" section');
  assert.match(section, /52 lines \(35 error, 17 control\)/);
  const rows = (first: string) => section.split('\n').filter((l) => l.startsWith(`| ${first} |`));

  for (const provider of ['flux', 'nova3-fr', 'nova3-multi', 'gpt4o', 'scribe']) {
    const cells = rows(provider)[0]?.split('|').map((c) => c.trim()) ?? [];
    assert.match(cells[2] ?? '', /^0\.\d{3}$/, `${provider}: a measured WER`);
    const [kept, fixed, lost] = cells.slice(4, 7).map(Number);
    assert.equal(kept! + fixed! + lost!, 35, `${provider}: kept + fixed + lost covers the 35 wrong lines`);
  }

  // The founder's numbers themselves, so the table cannot be swapped for any other run.
  assert.ok(rows('flux').some((l) => l.startsWith('| flux | 0.468 | 0.475 | 10 | 4 | 21 |')));
  assert.ok(rows('scribe').some((l) => l.startsWith('| scribe | 0.267 | 0.272 | 13 | 6 | 16 |')));
  assert.ok(rows('live').some((l) => l.startsWith('| live | oracle | 94% (33/35) | 6% (1/17) |')));
  assert.ok(rows('live').some((l) => l.startsWith('| live | flux | 49% (17/35) | 65% (11/17) |')));

  const rerun = doc.split(/^## /m).find((s) => s.startsWith('Streaming rerun')) ?? '';
  assert.match(rerun, /^\| nova3-fr-stream \| 0\.422 \| 0\.418 \| 0\.424 \| 9 \| 4 \| 22 \|/m);
  assert.match(rerun, /^\| scribe-stream \(`scribe_v2_realtime`\) \| 0\.407 \| 0\.306 \| 0\.456 \| 9 \| 5 \| 21 \|/m);

  for (const config of BRAIN_CONFIGS.filter((c) => c !== 'gate')) { // gate came after the baseline
    for (const source of ['oracle', 'flux']) {
      const row = rows(config).find((l) => l.includes(`| ${source} |`)) ?? '';
      assert.match(row, /\| \d+% \(\d+\/35\) \| \d+% \(\d+\/17\) \|/, `${config} over ${source}: flagged and false-flag counts`);
    }
  }
});
