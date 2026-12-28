import { useEffect, type RefObject } from 'react';

/**
 * Keeps a sticky header in sight while the iPhone keyboard is open. iOS doesn't
 * shrink the page for the keyboard. It slides the visible area down over the
 * page, which leaves anything stuck to the top of the page out of view.
 */
export function usePinToVisibleTop(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const pin = () => {
      if (!ref.current) return;
      // While zoomed in, the offset is the reader looking around, not the keyboard.
      const offset = view.scale > 1.01 ? 0 : Math.max(0, view.offsetTop);
      ref.current.style.transform = offset ? `translateY(${offset}px)` : '';
    };
    pin();
    view.addEventListener('scroll', pin);
    view.addEventListener('resize', pin);
    window.addEventListener('scroll', pin, { passive: true });
    return () => {
      view.removeEventListener('scroll', pin);
      view.removeEventListener('resize', pin);
      window.removeEventListener('scroll', pin);
    };
  }, [ref]);
}
