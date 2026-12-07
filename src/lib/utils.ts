/**
 * Merge conditional class names into a single string.
 * Lightweight alternative to clsx — no dependency needed.
 */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/**
 * For a date (or time) field: opens its calendar wherever the field is clicked, not only on the small calendar icon.
 * Browsers without showPicker simply keep their usual behaviour.
 */
export function openPicker(e: { currentTarget: HTMLInputElement }) {
  try {
    e.currentTarget.showPicker?.();
  } catch {
    /* already open, or not allowed here: nothing to do */
  }
}
