/**
 * What a takeover card says (F743): words from the copy contract, numbers from
 * the moment's own data, and a level that is a number and never a rank name.
 * And the purchase moment's key, which must name one purchase the same way on
 * every device.
 */

import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVEL_NAMES } from '@luvani/core';

import { streakGuiltIn } from '../copy/guilt.ts';
import { GAME_COPY } from '../game/copy.ts';
import { isSeenKey } from '../game/model.ts';
import { WALL_READY } from '../wall/wallCopy.ts';
import { celebrationKey, isRememberedInSeen, type CelebrationEvent } from './events.ts';
import { cardView, rowFor, shownTitle, spoken, type CardView } from './cardView.ts';
import { purchaseMoment, purchaseTransactionId } from './purchaseMoment.ts';
import { planBurst, type TakeoverCard } from './queue.ts';

const AT = 1_791_000_000_000;
const streak = (current: number, lifetimeDays: number, day = '2026-10-06'): CelebrationEvent => ({ type: 'streak-extended', key: celebrationKey.streak(day), origin: 'account', at: AT, data: { day, current, lifetimeDays } });
const milestone = (n: number): CelebrationEvent => ({ type: 'streak-milestone', key: celebrationKey.milestone(n, '2025-01-01'), origin: 'account', at: AT, data: { day: '2026-10-06', current: n, lifetimeDays: n + 20, milestone: n, runStart: '2025-01-01' } });
const level = (before: number, to: number): CelebrationEvent => ({ type: 'level-up', key: celebrationKey.level(to), origin: 'account', at: AT, data: { before, level: to } });
const badge = (id: string): CelebrationEvent => ({ type: 'badge-earned', key: celebrationKey.badge(id), origin: 'account', at: AT, data: { id } });

function cardOf(events: readonly CelebrationEvent[], budget = 3): TakeoverCard {
  const [first] = planBurst(events, budget);
  assert.ok(first, 'nothing to show');
  return { ...first, id: 'card-1' };
}

function everyString(view: CardView): string[] {
  return [view.title, ...(view.titleBefore === null ? [] : [view.titleBefore]), ...view.lines, ...view.rows, view.announce, ...(view.hero === null ? [] : [view.hero.unit])];
}

const carried = (current: number, lifetimeDays: number, day = '2026-10-06'): CelebrationEvent => ({ type: 'streak-extended', key: celebrationKey.streak(day), origin: 'account', at: AT, data: { day, current, lifetimeDays, form: 'carried' } });
const repairedOn = (runBefore: number, day = '2026-10-06'): CelebrationEvent => ({ type: 'streak-extended', key: celebrationKey.repair('2026-10-04'), origin: 'account', at: AT, data: { day, current: runBefore + 2, lifetimeDays: 40, form: 'repaired', runBefore } });

describe('Board A: the carried and repaired cards (founder, 2026-11-19)', () => {
  test('a run a freeze carried says how many days of French, with the lifetime line and a mint tick', () => {
    const view = cardView(cardOf([carried(13, 40)]));
    assert.equal(view.title, '13 days of French.');
    assert.deepEqual(view.lines, ['40 days you have practised']);
    assert.equal(view.mark, 'tick');
    assert.equal(view.hero, null);
    assert.equal(view.ground, 'paper');
  });

  test('a repaired run names the number the Streak screen promised, with the repair mark', () => {
    const view = cardView(cardOf([repairedOn(12)]));
    assert.equal(view.title, 'Your 12-day streak carries on.');
    assert.deepEqual(view.lines, ['40 days you have practised']);
    assert.equal(view.mark, 'repair');
    assert.equal(view.hero, null);
    assert.ok(isSeenKey(celebrationKey.repair('2026-10-04')));
    assert.ok(isRememberedInSeen(repairedOn(12)));
  });

  test('a plain extension keeps today\'s card', () => {
    const view = cardView(cardOf([streak(12, 240)]));
    assert.equal(view.mark, null);
    assert.equal(view.title, GAME_COPY.streak.line(12));
  });

  test('a repair and a milestone on one day make one takeover, the milestone, carrying "Your streak is back." as a row', () => {
    const cards = planBurst([milestone(7), repairedOn(5, '2026-10-06')], 3);
    assert.equal(cards.length, 1);
    assert.equal(cards[0]!.type, 'streak-milestone');
    assert.equal(cards[0]!.covers.length, 2, 'the repair moment would replay after the milestone played');
    const view = cardView({ ...cards[0]!, id: 'card-1' });
    assert.deepEqual(view.rows, [GAME_COPY.streak.restored]);
    assert.equal(rowFor(repairedOn(5)), GAME_COPY.streak.restored);
  });
});

const views: CardView[] = [
  cardView(cardOf([carried(13, 40)])),
  cardView(cardOf([repairedOn(12)])),
  cardView(cardOf([streak(1, 1)])),
  cardView(cardOf([streak(12, 240)])),
  ...[7, 30, 100, 365, 730].map((n) => cardView(cardOf([milestone(n)]))),
  cardView(cardOf([level(1, 2)])),
  cardView(cardOf([badge('streak-7')])),
  cardView(cardOf([badge('streak-7'), badge('first-conversation'), badge('quests-2026-10')])),
  cardView(cardOf([purchaseMoment({ plan: 'starter', periodEnd: '2026-11-06T10:00:00.000Z' }, AT)!])),
  // The last card of a burst, with the rest as rows.
  cardView(cardOf([streak(4, 9), level(5, 6), badge('goal-7'), badge('scene-own')], 1)),
];

describe('what a celebration card says — F743', () => {
  test('every line a card says states a fact and never threatens', () => {
    for (const view of views) {
      for (const line of everyString(view)) {
        assert.equal(streakGuiltIn(line), undefined, `"${line}" says "${streakGuiltIn(line) ?? ''}", which a celebration may never say`);
        assert.doesNotMatch(line, /[—–·]/, `"${line}" carries a dash or a middot`);
        assert.doesNotMatch(line, /\bin a row\b/i, `"${line}" claims days in a row, but covered days bridge a run (F741)`);
        assert.doesNotMatch(line, /!/, `"${line}" shouts`);
        for (const name of LEVEL_NAMES) assert.ok(!line.includes(name), `"${line}" names a rank, and levels are numbers`);
      }
      assert.ok(view.title.trim().length > 0, 'a card has no title to focus or announce');
      assert.ok(view.announce.startsWith(view.title.replace(/\.$/, '')), `"${view.announce}" does not lead with the card's title`);
    }
  });

  test('every number a card shows is the moment\'s own', () => {
    const run = cardView(cardOf([streak(12, 240)]));
    assert.deepEqual(run.hero, { value: 12, unit: GAME_COPY.streak.label });
    assert.deepEqual(run.lines, [GAME_COPY.streak.lifetime(240)], 'the lifetime count beside the run is not the stored one');
    assert.equal(run.announce, 'You practised today. 12 day streak');
    assert.equal(cardView(cardOf([streak(1, 1)])).title, GAME_COPY.streak.line(1));

    const week = cardView(cardOf([milestone(7)]));
    assert.equal(week.ground, 'coral');
    assert.deepEqual(week.hero, { value: 7, unit: GAME_COPY.streak.label });
    assert.equal(week.title, 'A whole week of French.');

    const medals = cardView(cardOf([badge('streak-7'), badge('first-conversation')]));
    assert.equal(medals.title, 'One week, First conversation');
    assert.deepEqual(medals.lines, ['You reached a 7-day streak.', 'You finished your first conversation.']);
    assert.equal(medals.badges.length, 2);

    const paid = cardView(cardOf([purchaseMoment({ plan: 'regular', periodEnd: '2026-11-06T10:00:00.000Z' }, AT)!]));
    assert.equal(paid.title, WALL_READY);
    assert.equal(paid.hero, null, 'a purchase card shows a number the moment does not carry');
    assert.deepEqual(paid.lines, []);
  });

  test('a level card says the number from the moment and never a rank name', () => {
    const view = cardView(cardOf([level(3, 4)]));
    assert.equal(view.title, 'XP level 4');
    assert.equal(view.titleBefore, 'XP level 3', 'the number does not change from the level the learner had');
    assert.deepEqual(view.lines, [GAME_COPY.level.line]);
    assert.equal(view.ground, 'blue');
    assert.equal(cardView(cardOf([level(2, 3), level(3, 5)])).titleBefore, 'XP level 2', 'two levels in one sitting do not count from the first');
  });

  test('the title a screen reader lands on says the whole moment, and a level never changes under it', () => {
    // The header's label is the announcement; the big number is hidden from a screen reader, so the header must say it.
    for (const view of views) {
      if (view.hero !== null) assert.ok(view.announce.includes(`${view.hero.value} ${view.hero.unit}`), `"${view.announce}" leaves out the number a screen reader cannot see`);
      else if (view.lines.length > 0) assert.ok(view.announce.includes(view.lines[0]!), `"${view.announce}" leaves out the card's main line`);
    }

    const rise = cardView(cardOf([level(3, 4)]));
    // For the eye: the old level until the title beat, then the new one.
    assert.equal(shownTitle(rise, { titleReached: false, screenReader: false }), 'XP level 3');
    assert.equal(shownTitle(rise, { titleReached: true, screenReader: false }), 'XP level 4');
    // Before the OS has answered, the swap plays, so a sighted learner never sees 4, then 3, then 4.
    assert.equal(shownTitle(rise, { titleReached: false, screenReader: null }), 'XP level 3');
    // With a screen reader on, the header the reader stands on never changes.
    assert.equal(shownTitle(rise, { titleReached: false, screenReader: true }), 'XP level 4', 'the header changed under a screen reader, so its focus is lost');
    assert.equal(shownTitle(rise, { titleReached: true, screenReader: true }), 'XP level 4');
    // A card with nothing to swap always shows its title.
    const run = cardView(cardOf([streak(12, 240)]));
    assert.equal(shownTitle(run, { titleReached: false, screenReader: false }), run.title);
  });

  test('the rows under "Also today" name what did not get a card of its own', () => {
    const last = cardView(cardOf([streak(4, 9), level(5, 6), badge('goal-7'), badge('scene-own')], 1));
    assert.equal(last.title, GAME_COPY.streak.line(4));
    assert.deepEqual(last.rows, ['XP level 6', 'Badge: Goal met 7 times', 'Badge: On your own']);
    assert.equal(rowFor(streak(9, 20)), '9 day streak');
    assert.equal(rowFor(badge('nothing-like-this')), null);
    assert.equal(spoken(['XP level 4', 'Earned from the French you produced.']), 'XP level 4. Earned from the French you produced.');
    assert.equal(spoken(['You practised today.', null, '5 day streak']), 'You practised today. 5 day streak');
  });

  test('a confirmed purchase is keyed by its confirmed plan and period, so it plays once on every device', () => {
    const grant = { plan: 'regular', periodEnd: '2026-11-06T10:00:00.000Z' } as const;
    const here = purchaseMoment(grant, AT);
    const there = purchaseMoment(grant, AT + 5000);
    assert.ok(here && there);
    assert.equal(here.key, there.key, 'two devices confirming one purchase would each play it');
    assert.equal(here.key, `purchase:regular.${Date.parse(grant.periodEnd)}`);
    assert.ok(isSeenKey(here.key), 'the synced seen list would refuse the purchase key, so it would replay');
    assert.equal(isRememberedInSeen(here), true);
    assert.notEqual(purchaseMoment({ plan: 'regular', periodEnd: '2026-12-06T10:00:00.000Z' }, AT)!.key, here.key, 'a later period is a different purchase');
    assert.equal(purchaseTransactionId({ plan: 'trial', periodEnd: '2026-11-06T10:00:00.000Z' }), null, 'the free trial is never a purchase');
    assert.equal(purchaseTransactionId({ plan: 'starter', periodEnd: null }), null);
    assert.equal(purchaseTransactionId({ plan: 'starter', periodEnd: 'soon' }), null);
  });
});
