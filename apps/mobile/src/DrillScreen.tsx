/**
 * The drill sitting — the review deck made active.
 *
 * One exercise per screen, calm. The screen renders engine state and calls the
 * pure functions in @luvani/core/drill; every pedagogical decision (what to ask,
 * how to grade, what a miss costs) already happened there. If logic that looks
 * like grading or selection appears in this file, it is in the wrong file.
 *
 * Every answer gets its own sheet (`drill/answerSheet.ts`, F759): mint for a
 * pass, sun for a typo the drill accepted, calm white paper for a miss, with
 * no mark, sound or haptic on a miss. The living bar under the header says
 * where the learner is, never how it is going. Never a number and never a
 * scold mid-session; the end card is the one place counts are allowed, where
 * they can be given context, and every count on it is the settle's read-back.
 *
 * Leaving early is honest and cheap: every exercise answered so far grades its
 * review card on the way out, and the unanswered rest simply stay due — nothing
 * is lost, counted, or held against the learner.
 *
 * Spoken drills may also consult the pronunciation scorer, but the grade is the
 * learner's word, banked before the scorer is asked. Scoring can only ever add
 * one calm line; it has no way to slow, block, or punish.
 *
 * What the sitting knows and does lives in its controller,
 * `useDrillController.ts` (stage 6 S5a); this file draws it.
 */

import { useEffect, type ReactNode } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { summariseDrill } from '@luvani/core';
import { bType, space, type } from './theme.ts';
import { useB, useThemedStyles, type B } from './main/bTheme.tsx';
import { EmptyStateCard } from './empty/EmptyStateCard.tsx';
import { Cloud } from './art/mascots/Cloud.tsx';
import { tapSettled } from './motion/haptics.ts';
import { Card, IconAction, PillButton } from './components.tsx';
import { Screen, ScrollScreen, ScreenHeader } from './layout.tsx';
import type { DrillShell } from './drill/DrillFrame.tsx';
import { AnswerSheet } from './drill/AnswerSheet.tsx';
import { firstTry } from './drill/firstTry.ts';
import { comboGlows } from './drill/combo.ts';
import { DRILL_END } from './drill/endCopy.ts';
import { SittingBar } from './drill/SittingBar.tsx';
import { EndActions, EndScene } from './celebrate/EndScene.tsx';
import { endPhrases } from './celebrate/endPhrases.ts';
import { retryButtonLabel, retryEnd, retrySitting } from './practice/stillSettling.ts';
import { MomentCard } from './drill/MomentCard.tsx';
import { momentShown } from './drill/momentShown.ts';
import { drillTitle } from './drill/title.ts';
import { DRILL_UNREAD } from './practice/mix.ts';
import { hasAnsweredWork, sittingStatement } from './practice/sittingOutcome.ts';
import { practiceOutcomes } from './practice/completion.ts';
import { PRACTICE_END } from './practice/copy.ts';
import { practiceEndCard } from './practice/saveState.ts';
import { DrillClock, LitField } from './drill/kinds/shared.tsx';
import { BestSentenceView, AppropriateReplyView } from './drill/kinds/choose.tsx';
import { FillBlankView, TapTranslateView } from './drill/kinds/build.tsx';
import { ListenTypeView, TranslationView } from './drill/kinds/write.tsx';
import { RepeatThisView } from './drill/kinds/RepeatThisView.tsx';
import { OwnWordsView } from './drill/kinds/OwnWordsView.tsx';
import { useDrillController, type DrillProps } from './useDrillController.ts';

/**
 * A finish with no end card to celebrate it is still felt: one settled tap,
 * once, as every finished drill was before end cards. The end card gives its
 * own `celebrate()` when the settle read the sitting back, so the two never
 * both play for one finish. Draws nothing.
 */
function FinishFelt() {
  useEffect(() => {
    tapSettled();
  }, []);
  return null;
}

// ───────────────────────────────────────────────────────────────── the screen

export function DrillScreen({
  userId,
  onDone,
  node,
  mix = false,
  onFinished,
  practice,
  onPracticeFinished,
}: DrillProps) {
  const bt = useB();
  const ds = useThemedStyles(makeDs);
  // The sitting, run by its controller: every state, effect and write it has.
  const {
    session, feedback, sheet, sheetFacts, focusLine, combo, clock,
    end, release, typed, setTyped, assembled, setAssembled,
    ownWords, judging, keeping, kept, keepFailed, unread, cannotResume,
    practiceSaved, practiceRetrying, assisted, isRetry,
    beatRef, micSuppressedRef, practiceRef, askedRef,
    heading, progress, fill, holding, pick, lit,
    answer, spoke, checkOwnWords, recordOwnWords, keepPhrase, advance, retryPractice, startRetry,
    finishAndLeave, leave, showPhrase, goSilent,
  } = useDrillController({ userId, onDone, node, mix, onFinished, practice, onPracticeFinished });

  // A sitting is an offer, not an obligation. Leaving persists what was
  // answered; the rest simply stays due. Never a count up here. Built once
  // and used by both branches below, because a pushed screen shows exactly
  // one way back and it is this one.
  // 2026-10-21 UI-008, artboard B-Drill: the close disc, the bar where
  // Phase B already draws it, and the words beside it only in a practice
  // sitting ("Phrase four of eight"). The title names the row for a screen
  // reader; the exercise's own eyebrow says what it is on glass.
  // 2026-10-31 drill B v2 (UI-016): DrillFrame draws this one header on the
  // stage band, over the kind's family colour.
  const header = (
    <ScreenHeader
      leave={{ onPress: leave, label: 'Leave', accessibilityLabel: 'Leave the drills', close: true }}
      title={session?.queue[0]?.kind ? drillTitle(session.queue[0].kind) : heading}
      centre={fill !== null && session !== null && !session.finished ? <SittingBar fill={fill} glow={comboGlows(combo)} /> : null}
      trailing={progress !== null ? (
        <Text accessibilityLiveRegion="polite" style={[bType.semi14, { color: bt.text }]}>{progress.label}</Text>
      ) : undefined}
    />
  );
  // What every kind's DrillFrame takes from the screen: the header, what leads
  // the answer area, and the pinned footer.
  const shell = (lead?: ReactNode, sheetNode?: ReactNode): DrillShell => ({ header, lead, sheet: sheetNode });
  // The one door on every terminal card, built once for the same reason as
  // the header: each terminal branch shows exactly one way out, and it is this
  // one. `finishAndLeave` and `leave` are the same callback.
  const doneFooter = <PillButton label="Done" onPress={finishAndLeave} />;

  // A resume with nothing to open. The two reasons read differently, because
  // only one of them is about phrases being gone.
  if (cannotResume !== null) {
    const copy = cannotResume === 'none'
      ? { title: PRACTICE_END.nothingToResume, body: PRACTICE_END.nothingToResumeBody }
      : { title: PRACTICE_END.cannotResume, body: PRACTICE_END.cannotResumeBody };
    return (
      <ScrollScreen footer={doneFooter}>
        <Card>
          <Text style={[type.title, { color: bt.text }]}>{copy.title}</Text>
          <Text style={[type.body, { color: bt.muted, marginTop: space(2) }]}>{copy.body}</Text>
        </Card>
      </ScrollScreen>
    );
  }

  // A practice link that could not be read: a reload of an old address, or one
  // typed by hand. Said plainly, and never opened as a different sitting.
  if (practice === 'invalid') {
    return (
      <ScrollScreen footer={doneFooter}>
        <Card>
          <Text style={[type.title, { color: bt.text }]}>{PRACTICE_END.unreadable}</Text>
          <Text style={[type.body, { color: bt.muted, marginTop: space(2) }]}>{PRACTICE_END.unreadableBody}</Text>
        </Card>
      </ScrollScreen>
    );
  }

  if (unread) {
    return (
      <ScrollScreen footer={doneFooter}>
        <Text style={[type.title, { color: bt.text, textAlign: 'center' }]}>{DRILL_UNREAD.title}</Text>
        <Text style={[type.body, { color: bt.muted, textAlign: 'center', marginTop: space(3) }]}>
          {DRILL_UNREAD.body}
        </Text>
      </ScrollScreen>
    );
  }

  if (session === null) {
    return (
      <Screen>
        <View style={ds.loading}>
          <ActivityIndicator color={bt.muted} />
        </View>
      </Screen>
    );
  }

  if (holding !== null) {
    return (
      <DrillClock.Provider value={clock}>
        <OwnWordsView
          key={holding.exercise.id}
          exercise={holding.exercise}
          typed={typed}
          onChange={setTyped}
          onCheck={checkOwnWords}
          onTake={recordOwnWords}
          quiet={micSuppressedRef.current}
          busy={judging}
          outcome={isRetry ? { ...holding, keep: false } : holding}
          onKeep={() => keepPhrase(holding.exercise)}
          keeping={keeping}
          kept={kept}
          keepFailed={keepFailed}
          shell={shell()}
        />
      </DrillClock.Provider>
    );
  }

  // The assisted retry's own end (LEARN-018): `retryEnd()` says what it shows,
  // which is no first-try tile, no XP and Done only. Calm: nothing settled,
  // so no delta, no confetti and no marks, because a right answer here was help.
  if (isRetry && session.finished) {
    const shown = retryEnd();
    return (
      <ScrollScreen footer={<EndActions done={{ label: 'Done', onPress: finishAndLeave }} />}>
        <View style={ds.ending}>
          <EndScene count={shown.firstTry} title={DRILL_END.title} sub={DRILL_END.deck} />
        </View>
      </ScrollScreen>
    );
  }

  // A practice sitting with nothing playable. Said as a fact with a real way
  // forward, never as a finish: nothing was answered, so nothing is recorded.
  if (practice !== undefined && session.finished && !hasAnsweredWork(session)) {
    return (
      <ScrollScreen footer={doneFooter}>
        <Card>
          <Text style={[type.title, { color: bt.text }]}>{PRACTICE_END.empty}</Text>
          <Text style={[type.body, { color: bt.muted, marginTop: space(2) }]}>{PRACTICE_END.emptyBody}</Text>
        </Card>
      </ScrollScreen>
    );
  }

  // A finished practice sitting. It waits for its grades to come back before it
  // says anything, and then says only what the outcomes support. A plan this
  // screen completed also waits, briefly, for the settle to read the sitting
  // back, so the end card's numbers arrive with the card and never after it.
  // The wait is drawn inside the screen with its Done, so there is a way out
  // while it lasts (F775).
  if (practice !== undefined && session.finished) {
    const held = practiceRef.current;
    if (practiceSaved === 'waiting' || held === null || end.state === 'waiting') {
      return (
        <ScrollScreen footer={doneFooter}>
          <View style={ds.ending}>
            <ActivityIndicator color={bt.muted} />
          </View>
        </ScrollScreen>
      );
    }
    // What the sitting showed, read by the data store's own rule, so the card
    // and the history can never disagree about a recall.
    const statement = sittingStatement(
      practiceOutcomes({ state: session, targets: held.targets, exercises: held.exercises, exposed: held.exposed, assisted }),
    );
    const card = practiceEndCard(practiceSaved, statement);
    // The assisted retry is offered only once the sitting is safe: a save
    // still to retry comes first, and a retry would only blur it.
    const again = card.retry ? null : retrySitting(session.answered, held.exercises, { isRetry });
    const againLabel = again === null ? null : retryButtonLabel(again.phraseKeys.length);
    return (
      <ScrollScreen footer={<EndActions retry={again !== null && againLabel !== null ? { label: againLabel, onPress: () => startRetry(again) } : null} done={{ label: 'Done', onPress: finishAndLeave }} />}>
        <View style={ds.ending}>
          {/* The end scene in place, its numbers only from the delta the settle
              read back. A sitting kept to finish saving, or not saved, has no
              delta and draws the calm scene: its statement says what is true. */}
          {end.state === 'settled' ? null : !card.retry && <FinishFelt />}
          <EndScene delta={end.state === 'settled' ? end.delta : null} release={release} title={card.title} sub={card.body}
            phrases={card.retry ? [] : endPhrases(session.answered, held.exercises)}>
            {/* Nothing is safe yet, so the one thing to offer is the same save
                again. The store replays the frozen plan, so it awards nothing twice. */}
            {card.retry && (
              <View style={{ alignItems: 'flex-start' }}>
                <IconAction layout="inline" icon="refresh" busy={practiceRetrying}
                  label={practiceRetrying ? PRACTICE_END.retrying : PRACTICE_END.retry}

                  disabled={practiceRetrying}
                  onPress={retryPractice}
                />
              </View>
            )}
          </EndScene>
        </View>
      </ScrollScreen>
    );
  }

  // Built empty: nothing due right now. One calm card and the way out. A
  // terminal card, so Done is its one door and it carries no back header.
  if (session.finished && session.answered.length === 0) {
    return (
      <ScrollScreen>
        {/* An empty bank is the good outcome, not a dead end. 2026-10-21
            UI-008, B-Empty-States "Review, all done": the same card
            the review deck draws, Cloud cheering (4A), because these two screens say the same
            thing, with Done as its one door. */}
        <EmptyStateCard
          figure={<Cloud pose="cheer" size={150} ink={bt.text} />}
          title="Nothing to review."
          body="Your next session adds more."
          action={{ label: 'Done', onPress: finishAndLeave }}
          ground="butter"
        />
      </ScrollScreen>
    );
  }

  // The end card: the one place numbers are allowed, where they have context,
  // and every one of them is the settle's read-back of this sitting (the
  // count of answers it got right is the sitting's own). While the settle is
  // still reading it back, the card waits inside the screen with its Done; if
  // it never answers, the finish stands in words with no number at all, felt
  // once, and a delta that lands after that is not drawn (`sittingEnd`,
  // F775). Terminal, so Done alone, no back header.
  if (session.finished) {
    const s = summariseDrill(session);
    const sub = s.unresolved > 0 ? DRILL_END.comingBack : DRILL_END.deck;
    const phrases = endPhrases(session.answered, askedRef.current);
    // "Practise the one still settling" (LEARN-018), once the end has spoken.
    const again = end.state === 'waiting' ? null : retrySitting(session.answered, askedRef.current, { isRetry });
    const againLabel = again === null ? null : retryButtonLabel(again.phraseKeys.length);
    return (
      <ScrollScreen footer={<EndActions retry={again !== null && againLabel !== null ? { label: againLabel, onPress: () => startRetry(again) } : null} done={{ label: 'Done', onPress: finishAndLeave }} />}>
        <View style={ds.ending}>
          {end.state === 'settled' ? (
            <EndScene delta={end.delta} count={firstTry(session).right} countOf={session.answered.length} release={release} title={DRILL_END.title} sub={sub} phrases={phrases} />
          ) : end.state === 'waiting' ? (
            <ActivityIndicator color={bt.muted} />
          ) : (
            <>
              <FinishFelt />
              <EndScene title={DRILL_END.title} sub={sub} phrases={phrases} />
            </>
          )}
        </View>
      </ScrollScreen>
    );
  }

  const exercise = session.queue[0];
  if (!exercise) return null; // Unreachable: an unfinished session has a head.
  const locked = feedback !== null;

  // The frame every kind stands in: the moment card leads the answer area,
  // and the answer sheet, while one is up, takes the foot from the kind's Check.
  const frame = shell(
    node?.moment !== undefined && momentShown({ afterTry: node.afterTry, answering: feedback !== null, answered: session?.answered.length ?? 0 }) ? <MomentCard moment={node.moment} /> : undefined,
    // The sheet draws no mark on a miss, and that is the rule rather than an
    // oversight: a mid-session message may not scold, and a drawing scolds
    // louder than a word. The scorer's whole say is its one muted line,
    // core's focus reason, already learner-safe: never a score.
    sheet !== null && sheetFacts !== null ? (
      <AnswerSheet key={beatRef.current} sheet={sheet} note={focusLine} onContinue={advance} kind={sheetFacts.kind} line={sheetFacts.line} />
    ) : null,
  );
  // A nearly lights the letters the learner missed in the field above the sheet.
  // A choose kind's pick, while its sheet is up, so its tile shows right or picked (drill/tileLook.ts).

  return (
    <DrillClock.Provider value={clock}>
    <LitField.Provider value={lit}>
      {exercise.kind === 'fill-blank' && (
        <FillBlankView key={exercise.id} exercise={exercise} typed={typed} onChange={setTyped} onAnswer={answer} locked={locked} shell={frame} />
      )}
      {exercise.kind === 'best-sentence' && <BestSentenceView exercise={exercise} onAnswer={answer} locked={locked} pick={pick} shell={frame} />}
      {exercise.kind === 'appropriate-reply' && (
        <AppropriateReplyView exercise={exercise} onAnswer={answer} locked={locked} pick={pick} shell={frame} />
      )}
      {exercise.kind === 'tap-translate' && (
        <TapTranslateView
          key={exercise.id}
          exercise={exercise}
          assembled={assembled}
          onAssembled={setAssembled}
          onAnswer={answer}
          locked={locked}
          shell={frame}
        />
      )}
      {exercise.kind === 'listen-type' && (
        <ListenTypeView exercise={exercise} typed={typed} onChange={setTyped} onAnswer={answer} locked={locked} shell={frame} />
      )}
      {exercise.kind === 'translate' && (
        <TranslationView
          exercise={exercise}
          typed={typed}
          onChange={setTyped}
          onAnswer={answer}
          locked={locked}
          help={practice !== undefined ? { shown: assisted.includes(exercise.id), onShow: () => showPhrase(exercise.id) } : undefined}
          shell={frame}
        />
      )}
      {exercise.kind === 'repeat-this' && (
        <RepeatThisView exercise={exercise} onAnswer={answer} onSpoke={spoke} onNoMic={goSilent} locked={locked} shell={frame} />
      )}
      {exercise.kind === 'own-words' && (
        <OwnWordsView
          key={exercise.id}
          exercise={exercise}
          typed={typed}
          onChange={setTyped}
          onCheck={checkOwnWords}
          onTake={recordOwnWords}
          quiet={micSuppressedRef.current}
          busy={judging}
          outcome={isRetry && ownWords !== null ? { ...ownWords, keep: false } : ownWords}
          onKeep={() => keepPhrase(exercise)}
          keeping={keeping}
          kept={kept}
          keepFailed={keepFailed}
          shell={frame}
        />
      )}
    </LitField.Provider>
    </DrillClock.Provider>
  );
}

function makeDs(bt: B) {
  return StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // A finished sitting's end card and the words under it.
  ending: { gap: space(4) },
});
}