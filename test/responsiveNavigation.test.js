import test from "node:test";
import assert from "node:assert/strict";

import {
  drawerReducer,
  getDrawerTabTarget,
  initialDrawerState,
  isDrawerDismissKey,
} from "../src/components/layout/responsiveNavigation.js";

test("responsive navigation opens, toggles, and closes predictably", () => {
  let state = drawerReducer(initialDrawerState, { type: "open" });
  assert.equal(state.isOpen, true);

  state = drawerReducer(state, { type: "toggle" });
  assert.equal(state.isOpen, false);

  state = drawerReducer(state, { type: "open" });
  state = drawerReducer(state, { type: "close" });
  assert.equal(state.isOpen, false);
});

test("route navigation always dismisses an open mobile drawer", () => {
  const state = drawerReducer({ isOpen: true }, { type: "navigate" });
  assert.deepEqual(state, initialDrawerState);
});

test("only Escape is treated as the keyboard dismiss action", () => {
  assert.equal(isDrawerDismissKey("Escape"), true);
  assert.equal(isDrawerDismissKey("Enter"), false);
  assert.equal(isDrawerDismissKey("Tab"), false);
});

test("drawer focus wraps at both ends without hijacking middle Tab presses", () => {
  assert.equal(
    getDrawerTabTarget({ key: "Tab", shiftKey: false, activeIndex: 2, itemCount: 3 }),
    0,
  );
  assert.equal(
    getDrawerTabTarget({ key: "Tab", shiftKey: true, activeIndex: 0, itemCount: 3 }),
    2,
  );
  assert.equal(
    getDrawerTabTarget({ key: "Tab", shiftKey: false, activeIndex: 1, itemCount: 3 }),
    null,
  );
});
