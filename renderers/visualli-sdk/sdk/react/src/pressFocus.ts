// The map takes the keyboard focus on a press (for its keys: arrows, + / -, Escape...), except on something that has a
// focus of its own to keep: a control (button, link) or a field (input, textarea, select, editable text). A host that
// puts a field on the map (an editor in edit mode) keeps it focused when it is pressed: taking the focus there dropped a
// phone's keyboard on every tap, and the next tap brought it back, so no word in the field could be selected.

/** What a press on the map leaves alone: controls and fields keep their own focus. */
export const KEEPS_FOCUS = 'button, a, input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** Whether a press on this target gives the map the keyboard focus. */
export function pressTakesMapFocus(target: EventTarget | null): boolean {
  const el = target as { closest?: (selector: string) => unknown } | null;
  return !el?.closest?.(KEEPS_FOCUS);
}
