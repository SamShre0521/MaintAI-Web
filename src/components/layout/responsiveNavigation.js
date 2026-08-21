export const initialDrawerState = Object.freeze({ isOpen: false });

export function drawerReducer(state, action) {
  switch (action.type) {
    case "open":
      return state.isOpen ? state : { isOpen: true };
    case "toggle":
      return { isOpen: !state.isOpen };
    case "close":
    case "navigate":
      return state.isOpen ? { isOpen: false } : state;
    default:
      return state;
  }
}

export const isDrawerDismissKey = (key) => key === "Escape";

export function getDrawerTabTarget({ key, shiftKey, activeIndex, itemCount }) {
  if (key !== "Tab" || itemCount < 1) return null;
  if (shiftKey && activeIndex <= 0) return itemCount - 1;
  if (!shiftKey && (activeIndex < 0 || activeIndex >= itemCount - 1)) return 0;
  return null;
}
