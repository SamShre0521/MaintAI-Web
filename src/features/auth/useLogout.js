import { useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { unregisterBrowserPush } from "../notifications/browserPush.js";
import { logout } from "./authSlice.js";

export default function useLogout(onLogout) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const inFlight = useRef(false);

  async function handleLogout() {
    if (inFlight.current) return;
    inFlight.current = true;
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await unregisterBrowserPush();
      onLogout();
      dispatch(logout());
      navigate("/", { replace: true });
    } catch {
      setLogoutError("Could not unregister browser notifications. Check your connection and retry logout.");
    } finally {
      inFlight.current = false;
      setIsLoggingOut(false);
    }
  }

  return { handleLogout, isLoggingOut, logoutError };
}
