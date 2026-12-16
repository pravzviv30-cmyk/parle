/**
 * Explore's access read for the new look (stage 6, S3): the same
 * `useExploreAccess` the old tab calls, kept outside look/ (look/importBan).
 */
import { useExploreAccess } from '../purchases/useExploreAccess.ts';

export function useExploreLookData(): { accessLabel: ReturnType<typeof useExploreAccess>['label'] } {
  const access = useExploreAccess();
  return { accessLabel: access.label };
}
