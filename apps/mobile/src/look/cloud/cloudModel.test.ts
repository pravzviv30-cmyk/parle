/**
 * Cloud's still, the model behind CloudSlot (stage 6, S2; Mélange, MF). The
 * plan's tests: Cloud never sits on a dark ground (MIX.md "Cloud", the successor
 * of P7), a still for every mood and pose S3 draws, and Cloud's one set of
 * colours (MIX.md: white body, pink limbs, a #141414 pen line).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cloudColours } from '../../palette.ts';
import { contrast } from '../../testing/contrast.ts';
import { lookSet, roomColours } from '../tokens.ts';
import { CLOUD_STILL_ARMS, CLOUD_STILL_MOODS, CLOUD_STILL_POSES, cloudGroundAllowed, peekBox, stillFor, type CloudGround } from './cloudModel.ts';

const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** What S3's boards ask of Cloud (stage5/per-screen.md: Today, Tabs, You, and the hero Today and Speak). */
const S3_MOODS = ['idle', 'wave', 'wow', 'proud', 'curious', 'oops', 'calm', 'encourage', 'wink', 'cheer', 'speak'] as const;
const S3_POSES = ['sit', 'stand', 'walk', 'peek', 'perch', 'hold', 'float'] as const;

const GROUNDS: readonly CloudGround[] = ['ground', 'surface', 'quiet', 'sun', 'room'];
const PLACES = [['light', false], ['dark', false], ['light', true], ['dark', true]] as const;

describe('Cloud never sits on a dark ground (MIX.md "Cloud", the successor of P7)', () => {
  test('Cloud is allowed exactly where its pen line stands off the ground, 3 to 1, in light, dark and the room', () => {
    for (const [mode, room] of PLACES) for (const ground of GROUNDS) {
      const colour = ground === 'room' ? roomColours().ground : lookSet(mode, room)[ground];
      const stands = contrast(cloudColours.ink, colour) >= 3;
      assert.equal(cloudGroundAllowed(mode, room, ground), stands,
        `${mode}${room ? ' room' : ''}: ${ground} is ${contrast(cloudColours.ink, colour).toFixed(2)} to 1, so Cloud should ${stands ? '' : 'not '}sit there`);
    }
  });

  test('light allows every page ground; dark and the room allow only periwinkle', () => {
    for (const ground of ['ground', 'surface', 'quiet', 'sun'] as const) assert.equal(cloudGroundAllowed('light', false, ground), true, `light refused ${ground}`);
    for (const [mode, room] of [['dark', false], ['light', true], ['dark', true]] as const) {
      assert.deepEqual(GROUNDS.filter((g) => cloudGroundAllowed(mode, room, g)), ['sun'], `${mode}${room ? ' room' : ''}`);
    }
  });

  test('the still for a refused ground is nothing, so a host on a dark ground draws no Cloud', () => {
    assert.equal(stillFor({ mode: 'dark', room: false, ground: 'surface', mood: 'idle', pose: 'sit' }), null);
    assert.equal(stillFor({ mode: 'light', room: true, ground: 'surface', mood: 'idle', pose: 'sit' }), null);
    assert.deepEqual(stillFor({ mode: 'dark', room: false, ground: 'sun', mood: 'idle', pose: 'sit' }), { mood: 'idle', pose: 'sit' });
  });

  test('CloudSlot takes its ground as a required prop and asks the model, with the room, before drawing', () => {
    const slot = strip(readFileSync(new URL('./CloudSlot.tsx', import.meta.url), 'utf8'));
    assert.match(slot, /\bground: CloudGround;/, 'the ground is optional, so a host can skip declaring it');
    assert.match(slot, /stillFor\(\{ mode, room, /, 'CloudSlot draws without asking stillFor where it is');
    assert.doesNotMatch(slot, /\bsplash\b/, 'Cloud has one set of colours now; the splash prop is gone');
  });

  test('no host wraps Cloud in a View of its own: the slot draws the frame and drops it with Cloud, so a refused Cloud leaves no gap', () => {
    const slot = strip(readFileSync(new URL('./CloudSlot.tsx', import.meta.url), 'utf8'));
    assert.match(slot, /if \(!still\) return null;[\s\S]*\bframe\b/, 'CloudSlot draws its frame before asking whether Cloud may sit there');
    const LOOK = fileURLToPath(new URL('../', import.meta.url));
    let framed = 0;
    for (const file of readdirSync(LOOK, { recursive: true }) as string[]) {
      if (!file.endsWith('.tsx') || file.startsWith('cloud/')) continue;
      const source = strip(readFileSync(join(LOOK, file), 'utf8'));
      const lone = source.match(/<View\b[^>]*>\s*<CloudSlot\b[^>]*?\/>\s*<\/View>/);
      assert.equal(lone, null, `look/${file} wraps Cloud in a View that stays when Cloud is refused: ${lone?.[0].slice(0, 70)}`);
      framed += source.match(/<CloudSlot\b[^>]*\bframe=/g)?.length ?? 0;
    }
    assert.ok(framed >= 10, `only ${framed} hosts pass a frame; the scan has gone blind`);
  });

  test('a Cloud pulled up above a card stands on the page, so it declares the page\'s ground, never the card\'s periwinkle (design review, MF)', () => {
    // A perch's frame lifts most of Cloud above the card onto the page. Declared
    // as sun, it drew on the dark page in dark, its pen line lost (DESIGN.md "Mélange").
    const LOOK = fileURLToPath(new URL('../', import.meta.url));
    let pulled = 0;
    for (const file of readdirSync(LOOK, { recursive: true }) as string[]) {
      if (!file.endsWith('.tsx') || file.startsWith('cloud/')) continue;
      const source = strip(readFileSync(join(LOOK, file), 'utf8'));
      for (const slot of source.matchAll(/<CloudSlot\b[^>]*?frame=\{\{[^}]*marginBottom: -\d+[^}]*\}\}[^>]*?\/>/g)) {
        pulled += 1;
        assert.doesNotMatch(slot[0], /ground="sun"/, `look/${file} lifts Cloud off its card but declares the card's ground: ${slot[0].slice(0, 90)}`);
      }
    }
    // The floor is the exact count; S3b removed Today's three and its perch (5 to 4).
    assert.ok(pulled >= 4, `only ${pulled} pulled-up Clouds found; the scan has gone blind`);
  });

  test('Settings\' Cloud perches over the Plan card on the page, so no S7b page declares the card\'s periwinkle (F1506)', () => {
    // Boards M4 and M6: Cloud stands on the page above the Plan card. Declared as
    // sun, it drew on the dark page in dark; refused there, M6's disc is MP's (MP-L5).
    const SETTINGS = fileURLToPath(new URL('../settings/', import.meta.url));
    let slots = 0;
    for (const file of readdirSync(SETTINGS).filter((name) => name.endsWith('.tsx'))) {
      for (const slot of strip(readFileSync(join(SETTINGS, file), 'utf8')).matchAll(/<CloudSlot\b[^>]*?\/>/g)) {
        slots += 1;
        assert.doesNotMatch(slot[0], /ground=(?:"sun"|\{[^}]*'sun')/, `look/settings/${file} declares the card's ground for a Cloud on the page: ${slot[0].slice(0, 120)}`);
      }
    }
    assert.ok(slots >= 6, `only ${slots} Clouds found under look/settings; the scan has gone blind`);
  });
});

describe('a still for every mood and pose S3 draws', () => {
  test('S3\'s moods and poses are all ported', () => {
    for (const mood of S3_MOODS) assert.ok(CLOUD_STILL_MOODS.includes(mood), `no still for the mood ${mood}`);
    for (const pose of S3_POSES) assert.ok(CLOUD_STILL_POSES.includes(pose), `no still for the pose ${pose}`);
  });

  test('a mood or pose not yet ported falls back to idle and sit, never to nothing', () => {
    const unported = (['listen', 'think', 'sleep', 'show'] as const).find((m) => !CLOUD_STILL_MOODS.includes(m));
    if (unported) assert.deepEqual(stillFor({ mode: 'light', room: false, ground: 'ground', mood: unported, pose: 'sit' }), { mood: 'idle', pose: 'sit' });
    const unportedPose = (['jump'] as const).find((p) => !CLOUD_STILL_POSES.includes(p));
    if (unportedPose) assert.deepEqual(stillFor({ mode: 'light', room: false, ground: 'ground', mood: 'wave', pose: unportedPose }), { mood: 'wave', pose: 'sit' });
  });

  test('the drawing file has a branch for every ported mood and pose', () => {
    const drawing = strip(readFileSync(new URL('./CloudStill.tsx', import.meta.url), 'utf8'));
    for (const mood of CLOUD_STILL_MOODS) assert.match(drawing, new RegExp(`\\b${mood}\\b`), `CloudStill.tsx never names the mood ${mood}`);
    for (const pose of CLOUD_STILL_POSES) assert.match(drawing, new RegExp(`\\b${pose}\\b`), `CloudStill.tsx never names the pose ${pose}`);
  });
});

describe('a still shows each gesture at its peak, not its first frame', () => {
  test('arms rest where the drawing\'s gesture peaks (Cloud.dc.html keyframes)', () => {
    assert.deepEqual(CLOUD_STILL_ARMS.wave, [6, -20], 'the wave still does not raise its hand (lvc-hello to -20)');
    assert.deepEqual(CLOUD_STILL_ARMS.cheer, [24, -16], 'the cheer still has its arms down (lvc-upL/R at 34%)');
    assert.deepEqual(CLOUD_STILL_ARMS.oops, [12, -8], 'the oops still does not shrug (lvc-shL/R at 40%)');
    assert.deepEqual(CLOUD_STILL_ARMS.wow, [26, -18], 'the wow still does not throw its arms (lvc-shakeL/R)');
    assert.deepEqual(CLOUD_STILL_ARMS.speak, [16, 0], 'the speak still does not gesture (lvc-gest at 50%)');
    for (const mood of CLOUD_STILL_MOODS) assert.ok(mood === 'idle' || CLOUD_STILL_ARMS[mood], `${mood} has no resting arms`);
  });
});

describe('Cloud wears one set everywhere (MIX.md "Cloud")', () => {
  test('a white body, pink limbs, and the #141414 pen line and marks', () => {
    assert.deepEqual(cloudColours, { body: '#FFFFFF', limb: '#E49BEA', ink: '#141414', accent: '#141414', shadow: 'rgba(0,0,0,0.18)' });
  });
});

describe('peek is a clipped box flush on the host\'s top edge (rive-contract.md "Host layout")', () => {
  test('the box is Cloud\'s width and 70% of that height', () => {
    assert.deepEqual(peekBox(120), { width: 120, height: 84 });
    assert.deepEqual(peekBox(150), { width: 150, height: 105 });
  });
});
