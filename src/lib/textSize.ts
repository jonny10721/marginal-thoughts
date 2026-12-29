export type TextSize = 'small' | 'medium' | 'large';

const KEY = 'mt-text-size';

export function readTextSize(): TextSize {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'small' || value === 'large' ? value : 'medium';
  } catch {
    return 'medium';
  }
}

/** The sizes themselves are in styles.css. */
export function applyTextSize(size: TextSize) {
  document.documentElement.dataset.textSize = size;
}

export function storeTextSize(size: TextSize) {
  applyTextSize(size);
  try {
    localStorage.setItem(KEY, size);
  } catch {
    // The choice still applies until the app closes.
  }
}
