/**
 * Cloud's still, the model behind CloudSlot (stage 6, S2). The plan's tests:
 * P7 (in Corail, Cloud never sits on the coral action ground), a still for
 * every mood and pose S3 draws, and Cloud's colours per theme and place
 * (stage5/tokens.md "Cloud's colours").
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { CLOUD_STILL_ARMS, CLOUD_STILL_MOODS, CLOUD_STILL_POSES, cloudColoursFor, cloudGroundAllowed, cloudPlace, peekBox, stillFor } from './cloudModel.ts';

const strip = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** What S3's boards ask of Cloud (stage5/per-screen.md: Today, Tabs, You, and the hero Today and Speak). */
const S3_MOODS = ['idle', 'wave', 'wow', 'proud', 'curious', 'oops', 'calm', 'encourage', 'wink', 'cheer', 'speak'] as const;
const S3_POSES = ['sit', 'stand', 'walk', 'peek', 'perch', 'hold', 'float'] as const;

describe('Cloud never sits on Corail\'s coral (P7)', () => {
  test('Corail refuses the action ground; every other ground is allowed', () => {
    assert.equal(cloudGroundAllowed('corail', 'action'), false);
    for (const ground of ['ground', 'surface', 'quiet', 'sun', 'room'] as const) {
      assert.equal(cloudGroundAllowed('corail', ground), true, `Corail refused ${ground}`);
      assert.equal(cloudGroundAllowed('citron', ground), true, `Citron refused ${ground}`);
    }
    assert.equal(cloudGroundAllowed('citron', 'action'), true, 'P7 is Corail\'s rule only');
  });

  test('the still for a refused ground is nothing, so a host on coral draws no Cloud', () => {
    assert.equal(stillFor({ theme: 'corail', ground: 'action', mood: 'idle', pose: 'sit' }), null);
    assert.deepEqual(stillFor({ theme: 'citron', ground: 'action', mood: 'idle', pose: 'sit' }), { mood: 'idle', pose: 'sit' });
  });

  test('CloudSlot takes its ground as a required prop and asks the model before drawing', () => {
    const slot = strip(readFileSync(new URL('./CloudSlot.tsx', import.meta.url), 'utf8'));
    assert.match(slot, /\bground: CloudGround;/, 'the ground is optional, so a host can skip declaring it');
    assert.match(slot, /stillFor\(/, 'CloudSlot draws without asking stillFor');
  });
});

describe('a still for every mood and pose S3 draws', () => {
  test('S3\'s moods and poses are all ported', () => {
    for (const mood of S3_MOODS) assert.ok(CLOUD_STILL_MOODS.includes(mood), `no still for the mood ${mood}`);
    for (const pose of S3_POSES) assert.ok(CLOUD_STILL_POSES.includes(pose), `no still for the pose ${pose}`);
  });

  test('a mood or pose not yet ported falls back to idle and sit, never to nothing', () => {
    const unported = (['listen', 'think', 'sleep', 'show'] as const).find((m) => !CLOUD_STILL_MOODS.includes(m));
    if (unported) assert.deepEqual(stillFor({ theme: 'citron', ground: 'ground', mood: unported, pose: 'sit' }), { mood: 'idle', pose: 'sit' });
    const unportedPose = (['jump'] as const).find((p) => !CLOUD_STILL_POSES.includes(p));
    if (unportedPose) assert.deepEqual(stillFor({ theme: 'citron', ground: 'ground', mood: 'wave', pose: unportedPose }), { mood: 'wave', pose: 'sit' });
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

describe('Cloud\'s colours come from the theme, the mode and the place', () => {
  test('the room and dark use the dark set; the splash its own; light screens the screen set', () => {
    assert.equal(cloudPlace('light', false), 'screen');
    assert.equal(cloudPlace('dark', false), 'dark');
    assert.equal(cloudPlace('light', true), 'splash');
    assert.equal(cloudPlace('dark', true), 'dark', 'the dark splash is the dark ground, so Cloud wears its dark set');
  });

  test('the values match stage5/tokens.md', () => {
    assert.deepEqual(cloudColoursFor('corail', 'screen'), { body: '#FFFFFF', limb: '#F04A2A', ink: '#2B1436', accent: '#7B4DFF', shadow: '#F5C4B3' });
    assert.deepEqual(cloudColoursFor('corail', 'dark'), { body: '#FFF6F2', limb: '#FF6F52', ink: '#2B1436', accent: '#FFC93C', shadow: '#120818' });
    assert.equal(cloudColoursFor('corail', 'splash').limb, '#FFC93C');
    assert.equal(cloudColoursFor('corail', 'splash').shadow, '#D9401F');
    for (const place of ['screen', 'dark', 'splash'] as const) {
      assert.deepEqual(cloudColoursFor('citron', place), { body: '#FFFFFF', limb: '#FF6A48', ink: '#1B1A3A', accent: '#2A45E8', shadow: '#E5B700' });
    }
  });
});

describe('peek is a clipped box flush on the host\'s top edge (rive-contract.md "Host layout")', () => {
  test('the box is Cloud\'s width and 70% of that height', () => {
    assert.deepEqual(peekBox(120), { width: 120, height: 84 });
    assert.deepEqual(peekBox(150), { width: 150, height: 105 });
  });
});
