import { Menu } from "lucide-react";

import NotificationBell from "../notifications/NotificationBell";

export default function Header({ isMenuOpen, menuButtonRef, onMenuOpen }) {
  return (
    <header className="header">
      <div className="header-leading">
        <button
          ref={menuButtonRef}
          type="button"
          className="navigation-menu-button"
          aria-label="Open navigation menu"
          aria-controls="application-sidebar"
          aria-expanded={isMenuOpen}
          onClick={onMenuOpen}
        >
          <Menu size={23} />
        </button>
        <h2 className="header-title">MaintAI</h2>
      </div>

      <NotificationBell />
    </header>
  );
}
