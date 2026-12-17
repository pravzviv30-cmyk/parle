/**
 * The preview seam's mode (stage 6 S1): `?preview=<key>&mode=light|dark`.
 * `&theme=light|dark` is the older name for the mode and still works. `&look=`
 * named Citron or Corail and is ignored since MF, one theme. Pure, so it is
 * tested without React Native; OnboardingPreview.tsx scopes every preview to what it returns.
 */
export function previewLook(search: string): { mode: 'light' | 'dark' | null } {
  const query = new URLSearchParams(search);
  const mode = query.get('mode') ?? query.get('theme');
  return { mode: mode === 'light' || mode === 'dark' ? mode : null };
}
