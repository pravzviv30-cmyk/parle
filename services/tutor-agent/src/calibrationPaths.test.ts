/**
 * Review of main, M3 and M4 (founder, 2026-12-07: delete them). Three optional
 * TypeSafe readers waited on a real-French calibration that was never approved,
 * so each approved...Calibration() returned null and none of them could run: the
 * Fix your line shortcut, the can-do quote and the Why? reason. They are deleted
 * with their switches; this keeps them gone. See docs/DELETION_LEDGER.md.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

test('the calibration-gated Jev readers stay deleted, with their wiring and switches', () => {
  for (const file of [
    'services/token-server/src/fixLineObserver.ts',
    'services/tutor-agent/src/correctionReason.ts',
    'services/tutor-agent/src/canDoEvidence.ts',
    'services/tutor-agent/src/canDoCalibration.ts',
    'services/tutor-agent/src/choiceProbability.ts',
  ]) assert.equal(existsSync(ROOT + file), false, `${file} is back`);
  for (const [file, gone] of [
    ['services/token-server/src/server.ts', /fixLineObserver/i],
    ['services/token-server/src/fixLineJudge.ts', /fixLineObserver/i],
    ['services/tutor-agent/src/agent.ts', /canDoEvidenceReaderFromEnv|correctionReasonReaderFromEnv/],
    ['services/token-server/.env.example', /LUVANI_FIX_LINE_JEV/],
    ['services/tutor-agent/.env.example', /LUVANI_CAN_DO_EVIDENCE|LUVANI_CORRECTION_REASONS/],
  ] as const) assert.doesNotMatch(readFileSync(ROOT + file, 'utf8'), gone, `${file} still wires a deleted reader`);
});
