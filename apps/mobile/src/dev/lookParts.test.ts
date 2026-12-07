/**
 * The parts specimen and Cloud's stills (stage 6, S2). The plan's acceptance is
 * a specimen of the parts in four looks at 375 and 320, so both are dev-only
 * preview keys that take `&look=` and `&mode=` like the S1 specimen.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

describe('the S2 specimens are dev-only preview keys in the asked look and mode', () => {
  test('look-parts and look-cloud are listed and drawn with the asked theme and mode', () => {
    const preview = strip(read('./OnboardingPreview.tsx'));
    for (const [key, view] of [['look-parts', 'LookParts'], ['look-cloud', 'LookCloud']] as const) {
      assert.match(preview, new RegExp(`'${key}'`), `${key} is not a preview key`);
      assert.match(preview, new RegExp(`screen === '${key}' \\? <${view} theme=\\{look\\} mode=\\{yourFrenchMode\\}`), `${key} does not draw ${view} in the asked look and mode`);
    }
  });

  test('the parts specimen draws every part, and the Cloud specimen the refused coral host', () => {
    const parts = strip(read('./LookParts.tsx'));
    assert.match(parts, /<Page[^>]*\bprimary=\{/, 'the parts specimen shows no filled button (it comes through the page\'s primary)');
    for (const name of ['QuietButton', 'LinkButton', 'IconButton', 'Field', 'Option', 'ListRow', 'Card', 'LeadCard', 'Note', 'Bar', 'Skeleton', 'Toast', 'Sheet', 'ConfirmSheet', 'ScreenHeader', 'TabBar', 'Page']) {
      assert.match(parts, new RegExp(`<${name}\\b`), `the parts specimen does not draw ${name}`);
    }
    const cloud = strip(read('./LookCloud.tsx'));
    assert.match(cloud, /ground="action"/, 'the Cloud specimen does not show the refused coral host');
  });
});
