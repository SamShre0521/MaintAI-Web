import "./layout.css";
import { useLocation } from "react-router-dom";

import Sidebar from "./Sidebar";
import Header from "./Header";
import { useResponsiveDrawer } from "./useResponsiveDrawer";

export default function AppLayout({ children, pageClassName = "" }) {
  const location = useLocation();
  const {
    isCompact,
    isOpen,
    openDrawer,
    closeDrawer,
    triggerRef,
    drawerRef,
  } = useResponsiveDrawer(location.pathname);

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Sidebar
        drawerRef={drawerRef}
        isCompact={isCompact}
        isOpen={isOpen}
        onClose={closeDrawer}
      />

      {isCompact && isOpen && (
        <button
          type="button"
          className="drawer-overlay"
          aria-label="Close navigation menu"
          onClick={() => closeDrawer(true)}
          tabIndex={-1}
        />
      )}

      <div
        className="main-content"
        aria-hidden={isCompact && isOpen ? true : undefined}
        inert={isCompact && isOpen ? true : undefined}
      >
        <Header
          isMenuOpen={isOpen}
          menuButtonRef={triggerRef}
          onMenuOpen={openDrawer}
        />

        <main id="main-content" className={`page ${pageClassName}`.trim()}>
          {children}
        </main>
      </div>
    </div>
  );
}
