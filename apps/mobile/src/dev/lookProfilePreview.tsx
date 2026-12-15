/** Profile in the new look, on fixtures (stage 6 S3): no network, no navigation. */
import type { ReactElement } from 'react';
import { ProfileBody } from '../look/profile/ProfileView.tsx';
import { profileState, type ProfileInput } from '../look/profile/profileModel.ts';

const maya: ProfileInput = {
  name: 'Maya', since: 'Learning French since October 2026', initial: 'M',
  stats: [
    { key: 'stage', value: 'Starter', label: 'stage', route: 'MyFrench' },
    { key: 'level', value: 'XP level 2', label: '130 XP', route: 'MyFrench' },
    { key: 'streak', value: '3 days', label: 'streak', route: 'Streak' },
  ],
  plan: { title: 'Free', line: 'Practice and review, a free 10-minute conversation every other day, and 1 streak freeze', action: 'See plans', target: 'Wall' },
  tutor: 'Émilie', preferences: 'Regular, Balanced corrections',
  memoryLocked: true, soundsLocked: true, sounds: 'One sound is ready to revisit', saved: '8 saved', help: true,
};
const none = { back: () => {}, settings: () => {}, open: () => {} };
const draw = (input: ProfileInput) => () => <ProfileBody state={profileState(input)} actions={none} />;

export const PROFILE_LOOK_PREVIEWS: Readonly<Record<string, { label: string; render: () => ReactElement }>> = {
  'look-profile-first': { label: 'Profile', render: draw(maya) },
  // The same page; the browser pass scrolls it to the fold.
  'look-profile-below-fold': { label: 'Profile: below the fold', render: draw(maya) },
  'look-profile-paid': { label: 'Profile: paid plan (undrawn)', render: draw({ ...maya, memoryLocked: false, soundsLocked: false,
    plan: { title: 'Core', line: 'Unlimited conversations, fair use. Renews 3 January', action: 'Compare plans', target: 'Subscription' } }) },
  'look-profile-plan-unread': { label: 'Profile: plan unread (undrawn)', render: draw({ ...maya,
    plan: { title: null, line: 'Checking your plan…', action: 'Compare plans', target: 'Subscription' } }) },
};
