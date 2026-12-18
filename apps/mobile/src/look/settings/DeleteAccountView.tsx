/**
 * Delete account in the new look (stage 6 S7b, contract point 8). A full page,
 * Cloud `calm` sit. "Keep my account" is the page primary and leaves; the
 * plain back, edge-swipe and hardware back leave the same way, each forgetting
 * the draft. "Verify and delete permanently" is a quiet danger link that only
 * calls `useDeleteAccount`'s verifyAndDelete. The page never turns red: a
 * wrong password shows under the field and Cloud says `oops`.
 */
import { useEffect } from 'react';
import { Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useBackToHome } from '../../nav/useBackToHome.ts';
import { useDeleteAccount } from '../../settings/useDeleteAccount.ts';
import { useDeleteAccountLookData } from '../../settings/useDeleteAccountLookData.ts';
import { useLook } from '../../main/bTheme.tsx';
import { lookText } from '../parts/text.ts';
import { Page } from '../parts/Page.tsx';
import { ScreenHeader } from '../parts/Header.tsx';
import { Card } from '../parts/Card.tsx';
import { Field } from '../parts/Field.tsx';
import { Note } from '../parts/Note.tsx';
import { LinkButton } from '../parts/Buttons.tsx';
import { CloudSlot } from '../cloud/CloudSlot.tsx';
import { deleteAccountLookActions, deleteAccountState, type DeleteAccountState } from './deleteAccountLookModel.ts';

/** The adapter's result, structurally (auth/types.ts AuthResult stays outside look/). */
type DeleteResult = { ok: true } | { ok: false; message: string };
type Nav = { addListener: (event: 'beforeRemove', listener: () => void) => () => void };

export function DeleteAccountView({ onDeleteAccount }: { onDeleteAccount: (reauthentication?: string) => Promise<DeleteResult> }) {
  const nav = useNavigation<Nav>();
  const { provider } = useDeleteAccountLookData();
  const draft = useDeleteAccount(onDeleteAccount);
  const state = deleteAccountState({ provider, deleting: draft.deleting, error: draft.deleteError, password: draft.deletePassword });
  const leave = useBackToHome();
  const actions = deleteAccountLookActions({ forgetDeleteDraft: draft.forgetDeleteDraft, verifyAndDelete: draft.verifyAndDelete, leave, hasPassword: state.hasPassword, deleting: draft.deleting });
  // Edge-swipe and hardware back remove the page without our buttons: forget the draft then too.
  const { forgetDeleteDraft } = draft;
  useEffect(() => nav.addListener('beforeRemove', forgetDeleteDraft), [nav, forgetDeleteDraft]);
  return <DeleteAccountBody state={state} actions={actions} password={draft.deletePassword} setPassword={draft.setDeletePassword} />;
}

export type DeleteAccountBodyActions = { keep: () => void; back: () => void; verify: () => void };

export function DeleteAccountBody({ state: s, actions, password, setPassword }: {
  state: DeleteAccountState; actions: DeleteAccountBodyActions; password: string; setPassword: (text: string) => void;
}) {
  const { colours: c } = useLook();
  const t = lookText();
  return <Page header={<ScreenHeader onBack={actions.back} />}
    primary={{ label: s.primary.label, onPress: actions.keep, waiting: s.primary.waiting }}
    secondary={<LinkButton danger label={s.remove.label} onPress={actions.verify} disabled={s.remove.disabled} />}>
    <Text accessibilityRole="header" style={[t.display('title3'), { color: c.ink }]}>{s.title}</Text>
    <Text style={[t.body('body'), { color: c.muted }]}>{s.body}</Text>
    {s.field ? <Card>
      <Field label={s.field.label} value={password} onChangeText={setPassword} placeholder={s.field.placeholder}
        secureTextEntry autoComplete="current-password" textContentType="password" error={s.field.error ?? undefined} />
    </Card> : null}
    {s.reauth ? <Text style={[t.body('body'), { color: c.muted }]}>{s.reauth}</Text> : null}
    {s.trouble !== null ? <Note bad>{s.trouble}</Note> : null}
    <CloudSlot mood={s.cloud.mood} pose={s.cloud.pose} ground={s.cloud.ground} size={140} />
  </Page>;
}
