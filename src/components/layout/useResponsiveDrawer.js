import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import {
  drawerReducer,
  getDrawerTabTarget,
  initialDrawerState,
  isDrawerDismissKey,
} from "./responsiveNavigation.js";

const COMPACT_NAVIGATION_QUERY = "(max-width: 1024px)";

const getInitialCompactState = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(COMPACT_NAVIGATION_QUERY).matches;

export function useResponsiveDrawer(routeKey) {
  const [{ isOpen }, dispatch] = useReducer(drawerReducer, initialDrawerState);
  const [isCompact, setIsCompact] = useState(getInitialCompactState);
  const triggerRef = useRef(null);
  const drawerRef = useRef(null);

  const openDrawer = useCallback(() => dispatch({ type: "open" }), []);
  const closeDrawer = useCallback((restoreFocus = true) => {
    dispatch({ type: "close" });

    if (restoreFocus && typeof window !== "undefined") {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return undefined;
    }

    const mediaQuery = window.matchMedia(COMPACT_NAVIGATION_QUERY);
    const updateCompactState = (event) => setIsCompact(event.matches);
    mediaQuery.addEventListener("change", updateCompactState);

    return () => mediaQuery.removeEventListener("change", updateCompactState);
  }, []);

  useEffect(() => {
    dispatch({ type: "navigate" });
  }, [routeKey]);

  useEffect(() => {
    if (!isOpen || !isCompact || typeof document === "undefined") return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => {
      drawerRef.current?.querySelector("[data-drawer-close]")?.focus();
    });
    const handleKeyDown = (event) => {
      if (isDrawerDismissKey(event.key)) {
        event.preventDefault();
        closeDrawer(true);
        return;
      }

      const focusableItems = Array.from(
        drawerRef.current?.querySelectorAll(
          "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])",
        ) || [],
      ).filter((element) => element.getClientRects().length > 0);
      const targetIndex = getDrawerTabTarget({
        key: event.key,
        shiftKey: event.shiftKey,
        activeIndex: focusableItems.indexOf(document.activeElement),
        itemCount: focusableItems.length,
      });

      if (targetIndex === null) return;
      event.preventDefault();
      focusableItems[targetIndex]?.focus();
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [closeDrawer, isCompact, isOpen]);

  useEffect(() => {
    if (!isCompact && isOpen) closeDrawer(false);
  }, [closeDrawer, isCompact, isOpen]);

  return {
    isCompact,
    isOpen,
    openDrawer,
    closeDrawer,
    triggerRef,
    drawerRef,
  };
}
