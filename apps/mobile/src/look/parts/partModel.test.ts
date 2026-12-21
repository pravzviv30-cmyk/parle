/**
 * Holo's shapes in Mélange's colours (stage 6 MF; melange-plan.md "part shapes
 * go in partModel"; audit H3). Every pill, chip, option and lead card the parts
 * draw takes its colours from one pure function, and each is measured here on
 * every ground it sits on, in light, dark and the room:
 * - words on their fill: 4.5 to 1 (R10);
 * - the shape stands off its ground by its fill or its outline: 3 to 1;
 * - a chosen chip or option says so with a mark, not with a fill alone.
 * A transparent fill shows the ground through it, so its words are measured on the ground.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';

import { contrast } from '../../testing/contrast.ts';
import { lookColours, roomColours, type LookColours } from '../tokens.ts';
import { chipShape, leadButton, optionShape, pillShape, switchLook, type ChipTone, type PillKind, type Shape } from './partModel.ts';

const SETS: ReadonlyArray<readonly [string, LookColours]> = [['light', lookColours.light], ['dark', lookColours.dark], ['room', roomColours()]];
type Host = 'ground' | 'surface' | 'sun' | 'second' | 'third';
const PAGE: readonly Host[] = ['ground', 'surface'];
const COLOUR_CARDS: readonly Host[] = ['sun', 'second', 'third'];

/** What the words sit on: the fill, or the host through a transparent fill. */
const behind = (shape: Shape, host: string) => (shape.fill === 'transparent' ? host : shape.fill);

function standsOff(shape: Shape, host: string): number {
  const fill = shape.fill === 'transparent' ? 1 : contrast(shape.fill, host);
  return Math.max(fill, contrast(shape.outline, host));
}

function check(where: string, shape: Shape, host: string) {
  const words = contrast(shape.ink, behind(shape, host));
  assert.ok(words >= 4.5, `${where}: the words are ${words.toFixed(2)} to 1`);
  const off = standsOff(shape, host);
  assert.ok(off >= 3, `${where}: the shape is ${off.toFixed(2)} to 1 on its ground`);
}

describe('pills (Holo .pl): one filled, the rest outlined in 2 points of ink', () => {
  test('on the page, the filled pill is the action and the others are outlined in ink', () => {
    for (const [name, c] of SETS) {
      assert.deepEqual(pillShape('filled', false, c), { fill: c.action, outline: c.action, ink: c.onAction }, name);
      assert.deepEqual(pillShape('outlined', false, c), { fill: 'transparent', outline: c.ink, ink: c.ink }, name);
      for (const kind of ['filled', 'outlined', 'waiting'] as const satisfies readonly PillKind[]) {
        for (const host of PAGE) check(`${name} ${kind} pill on ${host}`, pillShape(kind, false, c), c[host]);
      }
    }
  });

  test('on a colour card, the pills take the card\'s ink, whatever the mode', () => {
    for (const [name, c] of SETS) {
      assert.deepEqual(pillShape('filled', true, c), { fill: c.inkOnAccent, outline: c.inkOnAccent, ink: c.onInkOnAccent }, name);
      assert.deepEqual(pillShape('outlined', true, c), { fill: 'transparent', outline: c.inkOnAccent, ink: c.inkOnAccent }, name);
      for (const kind of ['filled', 'outlined', 'waiting'] as const satisfies readonly PillKind[]) {
        for (const host of COLOUR_CARDS) check(`${name} ${kind} pill on ${host}`, pillShape(kind, true, c), c[host]);
      }
    }
  });

  test('a waiting pill is the quiet colour with muted words, outlined so it never melts into the page', () => {
    for (const [name, c] of SETS) {
      assert.deepEqual(pillShape('waiting', false, c), { fill: c.quiet, outline: c.muted, ink: c.muted }, name);
      assert.deepEqual(pillShape('waiting', true, c), pillShape('waiting', false, c), `${name}: waiting looks the same on a colour card`);
    }
  });
});

describe('chips: outlined, and a chosen chip is filled in the selected colour with a tick (founder answer 3)', () => {
  const HOSTS: Readonly<Record<ChipTone, readonly Host[]>> = { plain: PAGE, onSun: COLOUR_CARDS, sun: PAGE };

  test('every chip clears its pairs on every ground it sits on', () => {
    for (const [name, c] of SETS) for (const tone of ['plain', 'onSun', 'sun'] as const) for (const on of [false, true]) {
      const shape = chipShape(tone, on, c);
      for (const host of HOSTS[tone]) {
        check(`${name} ${tone} chip${on ? ', chosen,' : ''} on ${host}`, shape, c[host]);
        if (shape.tick) assert.ok(contrast(shape.tick, shape.fill) >= 3, `${name} ${tone}: the tick is ${contrast(shape.tick, shape.fill).toFixed(2)} to 1`);
      }
    }
  });

  test('chosen is the soft fill, ink-on-accent words and outline, and a tick; unchosen has no tick', () => {
    for (const [name, c] of SETS) for (const tone of ['plain', 'onSun', 'sun'] as const) {
      assert.deepEqual(chipShape(tone, true, c), { fill: c.soft, outline: c.inkOnAccent, ink: c.inkOnAccent, tick: c.inkOnAccent }, `${name} ${tone}`);
      assert.equal(chipShape(tone, false, c).tick, null, `${name} ${tone}: an unchosen chip carries a tick`);
    }
  });

  test('unchosen: ink outline on the page, the card\'s ink on a colour card, and the sun chip keeps its sun', () => {
    for (const [name, c] of SETS) {
      assert.deepEqual(chipShape('plain', false, c), { fill: 'transparent', outline: c.ink, ink: c.ink, tick: null }, name);
      assert.deepEqual(chipShape('onSun', false, c), { fill: 'transparent', outline: c.inkOnAccent, ink: c.inkOnAccent, tick: null }, name);
      assert.deepEqual(chipShape('sun', false, c), { fill: c.sun, outline: c.inkOnAccent, ink: c.inkOnAccent, tick: null }, name);
    }
  });
});

describe('options (Holo .opt): a 62 pill with a radio ring at the right', () => {
  test('every option clears its pairs on the page, chosen or not', () => {
    for (const [name, c] of SETS) for (const chosen of [false, true]) {
      const o = optionShape(chosen, c);
      for (const host of PAGE) check(`${name} option${chosen ? ', chosen,' : ''} on ${host}`, o, c[host]);
      assert.ok(contrast(o.detail, o.fill) >= 4.5, `${name}: the detail is ${contrast(o.detail, o.fill).toFixed(2)} to 1`);
      assert.ok(contrast(o.ring, o.fill) >= 3, `${name}: the ring is ${contrast(o.ring, o.fill).toFixed(2)} to 1`);
    }
  });

  test('chosen fills the ring and ticks it, so the state is not the fill alone', () => {
    for (const [name, c] of SETS) {
      const off = optionShape(false, c);
      const on = optionShape(true, c);
      assert.deepEqual(off, { fill: c.surface, outline: c.ink, ink: c.ink, detail: c.muted, ring: c.ink, tick: null }, name);
      assert.deepEqual(on, { fill: c.soft, outline: c.inkOnAccent, ink: c.inkOnAccent, detail: c.inkOnAccent, ring: c.inkOnAccent, tick: c.onInkOnAccent }, name);
      assert.ok(contrast(on.tick!, on.ring) >= 3, `${name}: the tick is ${contrast(on.tick!, on.ring).toFixed(2)} to 1 on the filled ring`);
    }
  });
});

describe('the lead card is periwinkle with the ink pill in both modes', () => {
  test('its button stands off the lead (3 to 1) and its words off the button (4.5 to 1) in every set (R10)', () => {
    for (const [name, c] of SETS) {
      const { lead, fill, ink } = leadButton(c);
      assert.deepEqual({ lead, fill, ink }, { lead: c.sun, fill: c.inkOnAccent, ink: c.onInkOnAccent }, name);
      assert.ok(contrast(fill, lead) >= 3, `${name}: the lead's button is ${contrast(fill, lead).toFixed(2)} to 1 on the lead`);
      assert.ok(contrast(ink, fill) >= 4.5, `${name}: the button's words are ${contrast(ink, fill).toFixed(2)} to 1`);
      assert.deepEqual({ fill, ink }, { fill: pillShape('filled', true, c).fill, ink: pillShape('filled', true, c).ink }, `${name}: the lead's button is not the colour-card pill`);
    }
  });
});

describe('the switch (board M4 .sx, stage 6 step 4, F1507)', () => {
  test('the switch: off is a 2 px ink outline with an ink knob at the start; on is an ink fill with the knob at the end', () => {
    for (const [name, c] of [['light', lookColours.light], ['dark', lookColours.dark]] as const) {
      const off = switchLook(false, c);
      assert.deepEqual(off, { fill: 'transparent', outline: c.ink, knob: c.ink, end: false }, `${name} off`);
      const on = switchLook(true, c);
      assert.deepEqual(on, { fill: c.ink, outline: c.ink, knob: c.onInk, end: true }, `${name} on`);
      // The state is the outline and the knob's place, never a fill alone; each stands off the page.
      for (const ground of [c.ground, c.surface]) assert.ok(contrast(c.ink, ground) >= 3, `${name}: the switch's ink is under 3 to 1 on ${ground}`);
      assert.ok(contrast(on.knob, on.fill) >= 3, `${name}: the on knob is under 3 to 1 on its fill`);
    }
  });
});
