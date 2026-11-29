import { useSelector } from "react-redux";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquarePlus,
  ClipboardList,
  FileText,
  Library,
  CheckCircle,
  Upload,
  LogOut,
  Bot,
  X,
} from "lucide-react";

import useLogout from "../../features/auth/useLogout";
import "./layout.css";

export default function Sidebar({ drawerRef, isCompact, isOpen, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useSelector((state) => state.auth);
  const role = user?.role?.toLowerCase();
  const isManager = role === "manager";

  const { handleLogout, isLoggingOut, logoutError } = useLogout(() => onClose(false));

  const navigateTo = (path) => {
    onClose(false);
    navigate(path);
  };

  return (
    <aside
      ref={drawerRef}
      id="application-sidebar"
      className={`sidebar ${isOpen ? "sidebar--open" : ""}`}
      aria-label="Application navigation"
      aria-hidden={isCompact ? !isOpen : undefined}
      inert={isCompact && !isOpen ? true : undefined}
    >
      <div className="sidebar-top">
        <button
          type="button"
          className="drawer-close-button"
          data-drawer-close
          aria-label="Close navigation menu"
          onClick={() => onClose(true)}
        >
          <X size={22} />
        </button>

        <div className="user-profile">
          <div className="logo-circle">
            <Bot size={26} color="white" />
          </div>

          <div className="user-profile-details">
            <div className="user-name" title={user?.name || user?.email || "User"}>{user?.name || user?.email || "User"}</div>
            <div className="user-role">{user?.role || "Role"}</div>
          </div>
        </div>

        <div className="menu">
          {isManager && (
            <MenuItem
              icon={<LayoutDashboard />}
              title="Dashboard"
              active={location.pathname === "/manager"}
              onClick={() => navigateTo("/manager")}
            />
          )}

          <MenuItem
            icon={<MessageSquarePlus />}
            title="New Chat"
            active={location.pathname === "/assistant"}
            onClick={() => navigateTo("/assistant")}
          />

          <MenuItem
            icon={<FileText />}
            title="Document submissions"
            active={location.pathname === "/documents"}
            onClick={() => navigateTo("/documents")}
          />

          {isManager && (
            <>
              <MenuItem
                icon={<ClipboardList />}
                title="Pending"
                active={location.pathname === "/manager/pending"}
                onClick={() => navigateTo("/manager/pending")}
              />

              <MenuItem
                icon={<CheckCircle />}
                title="Approved"
                active={location.pathname === "/manager/approved"}
                onClick={() => navigateTo("/manager/approved")}
              />

              <MenuItem
                icon={<Library />}
                title="Knowledge base"
                active={location.pathname === "/manager/knowledge-base"}
                onClick={() => navigateTo("/manager/knowledge-base")}
              />

              <MenuItem
                icon={<Upload />}
                title="Upload Machine"
                active={location.pathname === "/manager/upload-machine"}
                onClick={() => navigateTo("/manager/upload-machine")}
              />
            </>
          )}
        </div>
      </div>

      <div className="sidebar-bottom">
        {logoutError && <p role="alert">{logoutError}</p>}
        <MenuItem icon={<LogOut />} title={isLoggingOut ? "Logging out…" : "Logout"} onClick={handleLogout} disabled={isLoggingOut} />
      </div>
    </aside>
  );
}

function MenuItem({ icon, title, active, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`menu-item ${active ? "active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      {icon}
      <span>{title}</span>
    </button>
  );
}
