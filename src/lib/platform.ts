export function shouldSuggestInstall(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  // iPads report themselves as Macs, but Macs have no touch screen.
  const ios =
    /iPhone|iPad|iPod/.test(nav.userAgent) ||
    (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
  const installed = nav.standalone || window.matchMedia?.('(display-mode: standalone)').matches;
  return ios && !installed;
}
