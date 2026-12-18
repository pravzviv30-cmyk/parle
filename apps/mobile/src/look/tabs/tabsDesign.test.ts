/**
 * The S3 tabs against the boards and DESIGN.md (stage 6 S3 design review,
 * F1397 and F1398). Source read as text, no renderer.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' ');

describe('the S3 tabs draw words on the lead in the lead\'s ink (R10)', () => {
  test('a challenge on the lead card writes in inkOnAccent, and the links on a sun or coral ground take the lead\'s ink', () => {
    const friends = read('../friends/FriendsView.tsx');
    assert.match(friends, /const ink = ch\.lead \? c\.inkOnAccent : c\.ink;/, 'the challenge does not pick the lead\'s ink');
    for (const word of ['title', 'total', 'explain']) {
      assert.match(friends, new RegExp(`\\{ color: ink, textAlign: 'center' \\}\\]\\}>\\{ch\\.${word}\\}`), `the challenge's ${word} writes in plain ink on the lead`);
    }
    assert.match(read('../speak/SpeakView.tsx'), /<LinkButton onLead label=\{PREPARE_FIRST\}/, 'Prepare first is plain ink on the lead');
    assert.match(read('../practice/PracticeView.tsx'), /<LinkButton onLead=\{sun\} label=\{details/, 'the sound guide link is plain ink on the sun card');
  });

  test('the identity disc writes its initial in ink on quiet, and the week\'s today dot follows the board', () => {
    assert.match(read('../profile/ProfileView.tsx'), /<Text style=\{\[t\.display\(24\), \{ color: c\.ink \}\]\}>\{state\.identity\.initial\}/, 'the disc writes inkOnAccent on quiet');
    const today = read('../today/TodayView.tsx');
    assert.match(today, /backgroundColor: d\.on \? c\.ink : d\.today \? c\.sun : c\.line/, 'today is not periwinkle, or an idle day is not the line colour (MF)');
    assert.match(today, /color: d\.on \? c\.surface : d\.today \? c\.inkOnAccent : c\.ink/, 'the today letter is not inkOnAccent');
  });

  test('the leads put their caps label top left, as Today and the boards do (R11)', () => {
    assert.match(read('../speak/SpeakView.tsx'), /t\.caps\(\), \{ color: onLead, alignSelf: 'flex-start' \}/, 'Speak centres its caps label');
    assert.match(read('../practice/PracticeView.tsx'), /t\.caps\(\), \{ color: c\.inkOnAccent, alignSelf: 'flex-start' \}\]\}>\{s\.lead\.eyebrow\}/, 'Practice centres its caps label');
  });
});

describe('the S3 tabs say what a control is and where it stands (R4)', () => {
  test('a locked row on Explore or Profile is a ListRow lock, so a screen reader hears it', () => {
    const explore = read('../explore/ExploreView.tsx');
    assert.match(explore, /lock=\{r\.pill \? \{ label: r\.pill, said: lockSpokenFor\(r\.pill\) \} : undefined\}/, 'Explore draws its lock as a silent pill');
    assert.doesNotMatch(explore, /<Pill tone="lock"/, 'Explore still draws a silent lock pill');
    const profile = read('../profile/ProfileView.tsx');
    assert.match(profile, /lock=\{row\.locked && row\.lock \? \{ label: unlockPlanName\(requiredPlan\(row\.lock\)\), said: lockSpoken\(requiredPlan\(row\.lock\)\) \} : undefined\}/, 'Profile draws its lock as a silent pill');
    assert.doesNotMatch(profile, /<Pill tone="lock"/, 'Profile still draws a silent lock pill');
  });

  test('Journey\'s Profile button shows the initial, and each friend\'s options button names the friend', () => {
    assert.match(read('../journey/JourneyView.tsx'), /<IconButton label="Profile" onPress=\{a\.openProfile\} icon=\{data\.initial \?/, 'Journey\'s Profile button is a bare dot');
    assert.match(read('../friends/FriendsView.tsx'), /<IconButton label=\{`Options for \$\{f\.name\}`\}/, 'every friend\'s options button has the same name');
  });
});

describe('the S3 tabs line up (unslop signs)', () => {
  test('a row\'s badge and trailing sit centred, not pinned to the top', () => {
    assert.match(read('../parts/ListRow.tsx'), /\{lock \|\| trailing \? <View style=\{\{ flexDirection: 'row', alignItems: 'center', gap: 8 \}\}>\{lock \? <Pill tone="lock" label=\{lock\.label\} \/> : null\}\{trailing\}<\/View> : null\}/, 'the badge and trailing are not wrapped');
  });

  test('Profile\'s See plans is a white button on its quiet card, and Practice draws no lone leading mark', () => {
    assert.match(read('../profile/ProfileView.tsx'), /<QuietButton label=\{state\.plan\.action\}/, 'See plans is quiet on quiet');
    assert.doesNotMatch(read('../practice/PracticeView.tsx'), /SavedMark/, 'Saved phrases still has the one leading mark');
  });
});
