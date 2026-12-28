/** The hosted preview can't save files or work offline, so it says so instead. */
export const IS_PREVIEW = import.meta.env.MODE === 'preview';

export function shouldSuggestInstall(): boolean {
  if (IS_PREVIEW) return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  // iPads report themselves as Macs, but Macs have no touch screen.
  const ios =
    /iPhone|iPad|iPod/.test(nav.userAgent) ||
    (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  const installed = nav.standalone || window.matchMedia?.('(display-mode: standalone)').matches;
  return ios && !installed;
}
