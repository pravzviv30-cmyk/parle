import { COACH_MARK_TEXT } from './tutor/coachMarks.ts';
import { momentAnswer } from './practice/statusLine.ts';
import { OutOfMinutesView } from './live/OutOfMinutesView.tsx';
import { WalkRoom } from './walk/WalkRoom.tsx';
import { currentCanDoQuote, getMission, sessionSettlementCopy } from '@luvani/core';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { paper, space, type, radius, HIT } from './theme.ts';
import { IconAction, Card, Press } from './components.tsx';
import { SupportBlock } from './SessionView.tsx';
import { ConfirmSheet } from './layout.tsx';
import { SWITCH_WAIT } from './live/switchToVoice.ts';
import { sessionCredit } from './recap/sessionCredit.ts';
import { RecapScreen } from './RecapScreen.tsx';
import { saveRecapKeepsake } from './live/recapKeepsake.ts';
import { keepsakeLines } from './live/keepsake.ts';
import { LiveErrorView } from './live/LiveErrorView.tsx';
import { connectionLine } from './live/connectionLine.ts';
import { typedDoorFor } from './live/typedDoor.ts';
import type { OrbState } from './tutor/VoiceOrb.tsx';
import { C2LiveRoom } from './live/C2LiveRoom.tsx';
import { paceLabel } from './live/liveRoomView.ts';
import { missionMinutes } from './home/estimate.ts';
import { choosingView } from './tutor/choosingView.ts';
import { LEAVE_LABEL, waitingFor, waitingView } from './tutor/waitingView.ts';
import { SafetyBanner, SafetyStopView } from './tutor/SafetyStopView.tsx';
import { tutorVoiceOf } from './tutor/tutorVoice.ts';
import { sceneControls, simplerLabel } from './tutor/sceneControls.ts';
import { dismissWin, winCard } from './tutor/missionWin.ts';
import { MissionWin } from './tutor/MissionWin.tsx';
import { OrbCue } from './tutor/OrbRipple.tsx';
import { sceneIllustration } from './art/flat/scenes.ts';
import { recapWait } from './tutor/recapWait.ts';
import { RoomWait } from './live/RoomWait.tsx';
import { OwnLeaseClosing } from './live/OwnLeaseClosing.tsx';
import { useB } from './main/bTheme.tsx';
import { ReportSheet } from './live/ReportSheet.tsx';
import { RoomLevels } from './live/RoomLevels.tsx';
import { useConvoController, type ConvoProps } from './useConvoController.ts';
/**
 * The free-conversation driver and surface.
 *
 * The convo sibling of LiveSessionScreen: connect on mount, publish the
 * microphone, render whatever the agent says to render. Everything pedagogical —
 * the scene, the coaching, when support appears, when the recap is due — happens
 * in the agent's brain; this screen is deliberately unable to disagree with it.
 *
 * What is deliberately absent compared to the lesson surface: no rung row and
 * no progress rail. A conversation is not a ladder, and a learner mid-sentence
 * does not need a score-like marker advancing above them.
 */

/**
 * The browser wants a gesture before it will play the tutor.
 *
 * On both surfaces now, not only inside a scene: the choosing moment promises
 * a tutor who asks out loud, and a promise that fails in silence is worse than
 * one that never got made. Sentence case rather than the caps micro-label,
 * because it is a control and DESIGN.md puts buttons in sentence case.
 */
function ListenPlaque({ onPress, tutorName }: { onPress: () => void; tutorName: string }) {
  const t = useB();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Tap to listen to ${tutorName}`}
      style={({ pressed }) => [st.listen, pressed && { opacity: 0.85 }]}
    >
      <Card style={{ alignItems: 'center' }}>
        <Text style={[type.bodyStrong, { color: t.text }]}>Tap to listen</Text>
      </Card>
    </Pressable>
  );
}

export function ConvoScreen(props: ConvoProps) {
  const {
    userId,
    onExit,
    onPractice,
    onJourney,
    walkMode,
    seedTopic,
    missionId,
  } = props;
  const {
    profile,
    tutorName,
    openedTyped,
    draft,
    transcriptVisible,
    setTranscriptVisible,
    quietVoice,
    onQuietVoice,
    modePending,
    confirming,
    setConfirming,
    reportPending,
    setReportPending,
    leftWithReport,
    setLeaving,
    typingOpen,
    switchAsking,
    setSwitchAsking,
    switching,
    tapToSend,
    onTapToSend,
    live,
    walkRefused,
    typing,
    stillThinking,
    goQuiet,
    safety,
    missionItems,
    ticks,
    sendDraft,
    changeInput,
    changeDraft,
    carriedRepliesRef,
    leaveCopy,
    convoDelta,
    recapActiveSec,
    resultShown,
    firstEarned,
    independentFinish,
    win,
    setWin,
    currentFinish,
    finishing,
    setFinishing,
    marks,
    closeMark,
    replayLine,
    momentTaps,
    askForAMoment,
    leaveTo,
    leaveNow,
    leaveFromSwitch,
    switchCopy,
    switchToVoice,
    practiseAfterRecap,
  } = useConvoController(props);
  const room = useB();
  const paperGround = room.ground;
  /**
   * Whether this room is the screen in front of the learner. The orb's meters
   * (live/RoomLevels) run only while it is, and the app is active.
   */
  const roomFocused = useIsFocused();

  // First, and before the recap and every status screen. A stop is normally
  // followed by the agent leaving the room, which the hook reads as a dropped
  // connection, so anything ordered above this would take the emergency number
  // off the screen a moment after it arrived.
  if (safety.kind === 'stop') {
    return <SafetyStopView surface={safety} onClose={leaveNow} />;
  }

  if (leftWithReport !== null) {
    return <View style={{ flex: 1, backgroundColor: paperGround }}>
      <ReportSheet tutorName={tutorName} sessionId={leftWithReport.sessionId} onClose={onExit} />
    </View>;
  }

  if (switching !== null) {
    return <RoomWait title={SWITCH_WAIT.headline} body={SWITCH_WAIT.note} leaveLabel="Leave" onLeave={leaveFromSwitch} />;
  }

  if (live.recap) {
    // F904: a scene with no learner reply offers no saved conversation text.
    const credit = sessionCredit(live.recap.recap.stats, carriedRepliesRef.current);
    return (
      <RecapScreen
        recap={live.recap.recap}
        settlementMessage={live.settlement ? sessionSettlementCopy(live.settlement) : null}
        completedMissionId={win.seen ? missionId : undefined}
        firstEarned={firstEarned}
        independentFinish={win.seen && independentFinish}
        delta={convoDelta}
        momentKey={live.sessionId}
        openReport={reportPending}
        onResultShown={resultShown}
        evidenceQuote={currentCanDoQuote(live.canDoEvidence, currentFinish, live.turns)}
        lines={keepsakeLines(live.turns)}
        onDone={leaveNow}
        onPractice={onPractice === undefined ? undefined : practiseAfterRecap}
        onSeeJourney={onJourney === undefined ? undefined : () => leaveTo(onJourney)}
        activeSec={recapActiveSec}
        carriedReplies={carriedRepliesRef.current}
        goals={missionItems}
        onSave={saveRecapKeepsake}
        conversationText={credit.savesText ? { ownerId: userId, conversation: live.sessionId && live.conversationText ? { sessionId: live.sessionId, title: live.recap.recap.topics[0]?.en ?? 'Your conversation', lines: live.conversationText } : null } : undefined}
      />
    );
  }

  if (walkRefused) return <RoomWait title="Walk mode is unavailable" body="The audio interruption check could not start. Go back and pick an ordinary scene." stage="No Walk session started" leaveLabel="Back" onLeave={leaveNow} />;

  if (live.status.phase === 'connecting' || live.status.phase === 'idle') {
    // The longest silence in the product, and it used to be one unchanging
    // sentence with no door, returned above every control this screen owns.
    // The words and the way out are both the view model's now. Leaving here is
    // safe: `leave()` takes the session number with it, so an attempt still
    // waiting on a token stands down rather than opening a room for a screen
    // that has gone. See tutor/waitingView.ts and live/startOwnership.ts.
    return <RoomWait state="connecting" title={waitingFor(tutorName)} leaveLabel={LEAVE_LABEL} onLeave={leaveNow} />;
  }

  if (live.status.phase === 'out-of-minutes') {
    return <OutOfMinutesView label={live.status.label} message={live.status.message} userId={userId} onExit={onExit} />;
  }

  if (live.status.phase === 'error' && live.status.failure === 'own-session-closing') {
    return <OwnLeaseClosing onRetry={live.start} onLeave={leaveNow} />;
  }

  if (live.status.phase === 'error') {
    // A microphone problem is a situation, not a dead end: the same tutor, the
    // same scene, typed instead of spoken. Which failures those are is the
    // taxonomy's business, rather than a regex over the rendered sentence, and
    // whether the door is offered at all is `typedDoorFor` rather than a
    // condition written out twice on two screens.
    //
    // Back leaves the room rather than walking away from it. A blocking failure
    // with a typed door deliberately keeps the room open so that door has
    // somewhere to go, so this is the one exit that has to close it.
    return (
      <LiveErrorView
        failure={live.status.failure}
        turns={live.turns}
        tutorName={tutorName}
        transcriptVisible={transcriptVisible}
        onTranscriptVisibility={setTranscriptVisible}
        message={walkMode ? "Walk mode cannot continue. Go back to try another scene or start a typed conversation." : live.status.message}
        settlementMessage={live.settlement ? sessionSettlementCopy(live.settlement) : null}
        restartAsText={live.settlement !== null}
        retryBlocked={live.settlement?.kind === 'pending' || live.settlement?.kind === 'reconciliation'}
        onBack={leaveNow}
        onType={!walkMode && typedDoorFor(live.status.failure, { typing }) ? goQuiet : null}
      />
    );
  }

  if (walkMode) return <WalkRoom tutor={tutorName} speaking={live.tutorSpeaking} micOpen={live.micOpen} finishing={finishing}
    safety={safety.kind === 'redirect' ? <SafetyBanner surface={safety} onDismiss={live.dismissSafety} /> : null}
    onExit={leaveNow} onMic={live.openMic} onHear={() => live.sendHear('scene')} onSlower={live.sendSlower}
    onFinish={() => { setFinishing(true); live.requestRecap(); }} />;

  const view = live.convo;

  // The opening moment: the tutor has asked, out loud and in English, what to
  // talk about. No menu — the circle listens, and whatever the learner says
  // (or types) becomes the scene. The first scene view replaces all of this.
  if (!view && live.opening) {
    const choosing = choosingView({
      textMode: typing,
      micOpen: live.micOpen,
      thinking: live.thinking,
      tutorSpeaking: live.tutorSpeaking,
      turns: live.turns,
      tutorName,
      typingOpen,
    });
    const line = connectionLine({ reconnecting: live.reconnecting, notice: live.notice });
    return <RoomLevels micTrack={live.audioTracks.mic} tutorTrack={live.audioTracks.tutor} micOpen={live.micOpen} tutorSpeaking={live.tutorSpeaking} focused={roomFocused} quietVoice={quietVoice}>
      <View style={{ flex: 1, minHeight: 0 }}>
        <C2LiveRoom report={{ pending: reportPending, onPending: setReportPending }} tutorName={tutorName} voice={tutorVoiceOf(profile)} description="Your French conversation" state={choosing.orb}
          caption={line.text ?? (live.thinking ? 'Thinking…' : live.tutorSpeaking ? `${tutorName} is speaking` : typing || typingOpen ? 'Typing, microphone paused' : live.micOpen ? 'Listening' : 'Ready when you are')}
          turns={live.turns} tutorSpeaking={live.tutorSpeaking} partialTranscript={live.partialTranscript}
          typing={typing || typingOpen} startedWithSpeech={!openedTyped} ready={!live.reconnecting && !live.waitingForTutor}
          modePending={modePending} active={roomFocused} transcriptVisible={transcriptVisible} onTranscriptVisibility={setTranscriptVisible} quietVoice={quietVoice} onQuietVoice={onQuietVoice}
          tapToSend={tapToSend} onTapToSend={onTapToSend} heldTurn={live.heldTurn} onSendTurn={live.sendTurn} wrappingUp={live.wrappingUp}
          draft={draft} onDraft={changeDraft} onSend={sendDraft} canSend={!live.tutorSpeaking && !live.thinking}
          onModeChange={next => void changeInput(next)} onMic={() => void (live.micOpen ? live.pauseMic() : live.openMic())} micOpen={live.micOpen}
          onEnd={() => setConfirming(true)} notice={choosing.helper}
          top={<>{live.audioBlocked ? <ListenPlaque onPress={live.resumeAudio} tutorName={tutorName} /> : null}
            {safety.kind === 'redirect' ? <SafetyBanner surface={safety} onDismiss={live.dismissSafety} /> : null}</>}
        />
      <ConfirmSheet visible={confirming} title={leaveCopy.title} body={leaveCopy.body}
        confirmLabel={leaveCopy.leave} cancelLabel={leaveCopy.stay}
        onConfirm={() => { setConfirming(false); setLeaving(true); }} onCancel={() => setConfirming(false)} />
      <ConfirmSheet visible={switchAsking} title={switchCopy.title} body={switchCopy.body}
        confirmLabel={switchCopy.confirm} cancelLabel={switchCopy.stay}
        onConfirm={switchToVoice} onCancel={() => setSwitchAsking(false)} />
      </View>
    </RoomLevels>;
  }

  if (!view) {
    // An open room and a silent tutor. The hook's watchdog ends this state one
    // way or the other; until it does there are words and a door, which is
    // exactly what a down agent used to look like without either.
    //
    // The banner rides in the view model rather than being remembered here.
    // This is an early return, so everything below it — including the scene's
    // own banner — never runs, and a redirect published during startScene used
    // to vanish. See tutor/waitingView.ts.
    const waiting = waitingView({ safety, tutorName });
    return <RoomWait title={waiting.headline} leaveLabel={waiting.leaveLabel} onLeave={leaveNow}
      banner={waiting.banner ? <SafetyBanner surface={waiting.banner} onDismiss={live.dismissSafety} /> : undefined} />;
  }

  // Finish promised a recap. Until it lands, this is what the promise looks
  // like: the scene steps aside rather than sitting there inviting another
  // sentence out of somebody who has just ended the conversation. The fifteen
  // second bail above is the floor under this, and the door is the same exit.
  // See tutor/recapWait.ts.
  const finishWait = recapWait({ finishing, recapArrived: live.recap !== null });
  if (finishWait) {
    return <RoomWait title={finishWait.headline} body={finishWait.note}
      leaveLabel={finishWait.leaveLabel} onLeave={leaveNow} />;
  }

  const listening = !live.tutorSpeaking;
  // The scene's own pace, never the allowance and never a countdown (2026-10-21 UI-008, B-Live).
  const paceMission = missionId ? getMission(missionId) : undefined;
  const scenePace = paceMission ? paceLabel(missionMinutes(paceMission)) : null;
  const controls = sceneControls({
    supportView: view.supportView,
    textMode: typing,
    listening,
    typingOpen,
    micOpen: live.micOpen,
  });
  // The scene's card waits while the orb ripples for the last goal, and only
  // then (tutor/useTaskTicks.ts); with movement reduced it arrives at once.
  const card = win.showing && !ticks.holdingCard ? winCard(missionId) : null;
  const wonMission = missionId ? getMission(missionId) : undefined;
  const line = connectionLine({ reconnecting: live.reconnecting, notice: live.notice });
  // One line at a time in the header: a dropped connection or a notice first,
  // and only when the slot is otherwise empty, the long-wait line.
  const headerLine = line.text ?? stillThinking;
  // The orb says one thing at a time, and thinking outranks everything: the
  // learner has just spoken and nothing has come back yet.
  const orbState: OrbState = live.thinking
    ? 'thinking'
    : live.tutorSpeaking
      ? 'speaking'
      : typing
        ? 'idle'
        : // A closed microphone is not listening, and drawing it that way is the
          // half of F274 that made the other half invisible: the learner had no
          // reason to look for a control, because the orb said it was already
          // hearing them. `ready` is the same state the chooser's circle wears.
          controls.showOpenMic
          ? 'ready'
          : 'listening';

  return <RoomLevels micTrack={live.audioTracks.mic} tutorTrack={live.audioTracks.tutor} micOpen={live.micOpen} tutorSpeaking={live.tutorSpeaking} focused={roomFocused} quietVoice={quietVoice}>
    <OrbCue value={ticks.cue}>
    <View style={{ flex: 1, minHeight: 0 }}>
      <C2LiveRoom report={{ pending: reportPending, onPending: setReportPending }} tutorName={tutorName} voice={tutorVoiceOf(profile)} description={missionId ? getMission(missionId)?.titleEn ?? 'Guided conversation' : seedTopic?.en ?? 'Your French conversation'}
        title={missionId ? getMission(missionId)?.title : undefined} pace={scenePace} goals={missionItems} helpKind={view.supportView.kind}
        moreHelp={{ disabled: !listening, onPress: () => { closeMark(); live.sendHelp(); } }}
        state={live.reconnecting ? 'connecting' : orbState}
        caption={headerLine ?? (live.thinking ? 'Thinking…' : live.tutorSpeaking ? `${tutorName} is speaking` : typing || typingOpen ? 'Typing, microphone paused' : live.micOpen ? 'Listening' : 'Microphone paused')}
        turns={live.turns} tutorSpeaking={live.tutorSpeaking} partialTranscript={live.partialTranscript}
        typing={typing || typingOpen} startedWithSpeech={!openedTyped} ready={!live.reconnecting && !finishing}
        modePending={modePending} active={roomFocused} transcriptVisible={transcriptVisible} onTranscriptVisibility={setTranscriptVisible} quietVoice={quietVoice} onQuietVoice={onQuietVoice}
          tapToSend={tapToSend} onTapToSend={onTapToSend} heldTurn={live.heldTurn} onSendTurn={live.sendTurn} wrappingUp={live.wrappingUp}
        draft={draft} onDraft={changeDraft} onSend={sendDraft} canSend={listening && !live.thinking}
        onModeChange={next => void changeInput(next)} onMic={() => void (live.micOpen ? live.pauseMic() : live.openMic())} micOpen={live.micOpen}
        onEnd={() => setConfirming(true)} onReplayTutor={listening && !typing ? () => live.sendHear('scene') : undefined}
        top={<>{live.audioBlocked ? <ListenPlaque onPress={live.resumeAudio} tutorName={tutorName} /> : null}
          {replayLine ? <Text accessibilityLiveRegion="polite" style={[type.small, { color: paper.onInk }]}>{replayLine}</Text> : null}
          {safety.kind === 'redirect' ? <SafetyBanner surface={safety} onDismiss={live.dismissSafety} /> : null}</>}
        support={view.supportView.kind !== 'none' ? <SupportBlock support={view.supportView} onHearLine={controls.showHearIt ? () => live.sendHear() : undefined}
          // A tapped option lands in the box, not on the wire: the learner
          // still decides to send it, and can change a word first. Only while
          // the box is open, so a tap never fills a draft nobody can see.
          onOptionPress={typing || typingOpen ? changeDraft : undefined} /> : undefined}
        notice={momentTaps > 0 ? momentAnswer(tutorName) : view.coachLine}
        tools={<>
          {marks.showing ? <Press onPress={closeMark} haptic="none" accessibilityLabel={`${COACH_MARK_TEXT[marks.showing]} Tap to close.`} style={[st.mark, { backgroundColor: room.primary }]}><Text style={[type.small, { color: room.onPrimary }]}>{COACH_MARK_TEXT[marks.showing]}</Text></Press> : null}
          {!typing && <IconAction layout="inline" icon="chat" label="Simpler" accessibilityLabel={simplerLabel(tutorName)} disabled={!listening} onPress={() => { closeMark(); live.sendSlower(); }} />}
          <IconAction layout="inline" icon="moment" label="Give me a moment" onPress={askForAMoment} />
          {!typing && <IconAction layout="inline" icon="translate" label="In English" disabled={!listening} onPress={() => { closeMark(); live.sendEnglish(); }} />}
        </>}
        footer={card ? <><ScrollView style={{ maxHeight: 260 }} keyboardShouldPersistTaps="handled"><MissionWin card={card} art={wonMission ? sceneIllustration(wonMission.id) : null}
          momentKey={`${live.sessionId ?? 'room'}:${missionId ?? 'scene'}`} onKeep={() => setWin(dismissWin)}
          onFinish={() => { setWin(dismissWin); setFinishing(true); live.requestRecap(); }} /></ScrollView>
          <IconAction icon="close" label="End session" onPress={() => setConfirming(true)} /></> : undefined}
      />
      <ConfirmSheet visible={confirming} title={leaveCopy.title} body={leaveCopy.body}
        confirmLabel={leaveCopy.leave} cancelLabel={leaveCopy.stay}
        onConfirm={() => { setConfirming(false); setLeaving(true); }} onCancel={() => setConfirming(false)} />
      <ConfirmSheet visible={switchAsking} title={switchCopy.title} body={switchCopy.body}
        confirmLabel={switchCopy.confirm} cancelLabel={switchCopy.stay}
        onConfirm={switchToVoice} onCancel={() => setSwitchAsking(false)} />
    </View>
    </OrbCue>
  </RoomLevels>;
}

const st = StyleSheet.create({
  listen: { minHeight: HIT, paddingHorizontal: space(5), paddingTop: space(3) },
  // A note, not a dialogue: no border, no shadow, nothing to answer. The touch
  // floor is here because the whole strip is what dismisses it. It sits in the
  // room's Help sheet, so it takes the room's primary pill pair (`useB()`),
  // which keeps its edge on the dark sheet too.
  mark: {
    minHeight: HIT,
    justifyContent: 'center',
    alignSelf: 'stretch',
    paddingHorizontal: space(4),
    paddingVertical: space(2),
    marginBottom: space(2),
    borderRadius: radius.chip,
  },
});
