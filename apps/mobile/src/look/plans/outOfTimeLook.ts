/**
 * Out of time in the new look (stage 6 S7b, Minutes board): one heading over
 * the state's own title and message. The words are passed in: a container
 * outside look/ calls `outOfTimeWords` or `untimedOutOfTimeWords`
 * (purchases/outOfTime.ts is banned here). The card itself enforces nothing;
 * the token server refuses the session. Imports no React.
 */
import { YOURS_DECLINE, YOURS_NEXT } from '../../wall/wallCopy.ts';
import type { CloudMood, CloudPose } from '../cloud/cloudModel.ts';

export const OUT_OF_TIME_HEADING = 'Speaking is paused for now';

export type OutOfTimeAct = 'practice' | 'plans';
export type OutOfTimeLookInput = { words: { title: string; message: string }; /** A paid plan whose time is used. */ paying: boolean };
export type OutOfTimeLook = {
  heading: string; title: string; message: string;
  /** The host page places this as its one filled button (P4). */
  primary: { label: string; act: OutOfTimeAct };
  quiet: { label: string; act: OutOfTimeAct } | null;
  cloud: { mood: CloudMood; pose: CloudPose };
};

export function outOfTimeLook({ words, paying }: OutOfTimeLookInput): OutOfTimeLook {
  const practice = { label: YOURS_DECLINE, act: 'practice' as const };
  const plans = { label: YOURS_NEXT, act: 'plans' as const };
  return {
    heading: OUT_OF_TIME_HEADING, title: words.title, message: words.message,
    primary: paying ? plans : practice,
    quiet: paying ? practice : plans,
    cloud: paying ? { mood: 'calm', pose: 'stand' } : { mood: 'encourage', pose: 'sit' },
  };
}
