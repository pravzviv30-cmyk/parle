import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { canDoGroups, journeyScreen, JOURNEY_LOOK_COPY, type JourneySection } from './journeyModel.ts';

const lockedSection = (key: JourneySection['key'], teaser: string): JourneySection => ({ key, locked: true, teaser, feature: key === 'sounds' ? 'sounds' : 'fullJourney', plan: 'Core' });
const openSection = (key: JourneySection['key']): JourneySection => ({ key, locked: false, teaser: null, feature: 'fullJourney', plan: 'Core' });

describe('Journey in the new look (You.dc.html)', () => {
  test('first screen on Free: proud walk in the band; the locked rows become one "With Core" card with one badge', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [lockedSection('canDo', 'a'), lockedSection('thenNow', 'b'), lockedSection('sounds', 'c'), lockedSection('help', 'h')] });
    assert.equal(s.state, 'ready');
    assert.deepEqual(s.cloud, { mood: 'proud', pose: 'walk' });
    assert.equal(s.locked.length, 1);
    assert.deepEqual(s.locked[0], { title: 'With Core', plan: 'Core', feature: 'fullJourney', lines: ['a', 'b', 'c'] });
    assert.deepEqual(s.open, []);
  });
  test('the sections open on Core: every open section shows, Help you needed is off, no locked card', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [openSection('canDo'), openSection('thenNow'), openSection('help'), openSection('sounds')] });
    assert.deepEqual(s.open, ['canDo', 'thenNow', 'sounds']);
    assert.deepEqual(s.locked, []);
  });
  test('a lock that needs another plan keeps its own honest badge', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [lockedSection('canDo', 'a'), { ...lockedSection('week', 'w'), plan: 'Max' }] });
    assert.deepEqual(s.locked.map((g) => g.title), ['With Core', 'With Max']);
  });
  test('the end of the page: Cloud floats, calm', () => {
    assert.deepEqual(journeyScreen({ read: 'ready', empty: false, sections: [] }).endCloud, { mood: 'calm', pose: 'float' });
  });
  test('new learner: wave walk; loading and unread draw no Cloud', () => {
    assert.deepEqual(journeyScreen({ read: 'ready', empty: true, sections: [] }).cloud, { mood: 'wave', pose: 'walk' });
    assert.equal(journeyScreen({ read: 'ready', empty: true, sections: [] }).state, 'new');
    assert.equal(journeyScreen({ read: 'loading', empty: false, sections: [] }).cloud, null);
    assert.equal(journeyScreen({ read: 'unread', empty: false, sections: [] }).state, 'unread');
  });

});

// S6, the adopted change 7 (ux-structure/proposal.md): Journey leads with what you can now say.
describe('Journey led by what you can now say (S6, change 7)', () => {
  const all = (keys: JourneySection['key'][]) => keys.map(openSection);
  test('on Core the can-dos lead, then Then and now, then level, XP and streak as the smaller band', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: all(['yourFrench', 'progress', 'canDo', 'thenNow', 'help', 'sounds', 'week']) });
    assert.deepEqual(s.order, ['canDo', 'thenNow', 'band', 'yourFrench', 'progress', 'stages', 'sounds', 'week']);
  });
  test('on Free nothing locked leads: Your French leads, the band follows, the "With Core" card comes after what is open', () => {
    const s = journeyScreen({ read: 'ready', empty: false, sections: [openSection('yourFrench'), lockedSection('canDo', 'a'), lockedSection('thenNow', 'b'), lockedSection('sounds', 'c')] });
    assert.deepEqual(s.order, ['yourFrench', 'band', 'stages', 'locked']);
    assert.equal(s.order.indexOf('locked') > s.order.indexOf('yourFrench'), true);
  });
  test('loading, unread and new draw no order', () => {
    assert.deepEqual(journeyScreen({ read: 'loading', empty: false, sections: [] }).order, []);
    assert.deepEqual(journeyScreen({ read: 'ready', empty: true, sections: [] }).order, []);
  });
  test('can-dos group by situation in spine order; earned on your own first inside each group; groups with an earned can-do first', () => {
    const place: Record<string, 'cafe' | 'street' | 'home'> = { a: 'cafe', b: 'street', c: 'cafe', d: 'home' };
    const rows = [
      { missionId: 'a', mark: 'helped' as const }, { missionId: 'b', mark: 'none' as const },
      { missionId: 'c', mark: 'earned' as const }, { missionId: 'd', mark: 'earned' as const },
    ];
    const groups = canDoGroups(rows, (id) => place[id]);
    assert.deepEqual(groups.map((g) => [g.heading, g.rows.map((r) => r.missionId)]), [
      [JOURNEY_LOOK_COPY.situation.cafe, ['c', 'a']],
      [JOURNEY_LOOK_COPY.situation.home, ['d']],
      [JOURNEY_LOOK_COPY.situation.street, ['b']],
    ]);
    assert.equal(groups[0]!.earned, 1);
  });
  test('a can-do with no known place still shows, under "Other scenes", last', () => {
    const groups = canDoGroups([{ missionId: 'x', mark: 'earned' as const }, { missionId: 'a', mark: 'none' as const }], (id) => (id === 'a' ? 'cafe' : undefined));
    assert.deepEqual(groups.map((g) => g.heading), [JOURNEY_LOOK_COPY.situation.cafe, JOURNEY_LOOK_COPY.otherScenes]);
  });
  test('every situation heading is plain words: no loss, no em dash', () => {
    for (const line of [...Object.values(JOURNEY_LOOK_COPY.situation), JOURNEY_LOOK_COPY.otherScenes]) {
      assert.doesNotMatch(line, /—|lose|lost|streak/i);
    }
  });
});
