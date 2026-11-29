import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { browserPushEnabled, hasBrowserPush, registerBrowserPush, subscribeToBrowserPush, showBrowserPush } from "./browserPush.js";
import { getPushNotificationDisplay } from "./pushNotificationPath.js";
import { loadNotifications, refreshUnreadCount } from "./notificationSlice.js";

export default function BrowserPushListener() {
  const sessionToken = useSelector((state) => state.auth.token);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!sessionToken || !hasBrowserPush()) return;

    let active = true;
    let unsubscribe;
    const sync = () => {
      if (browserPushEnabled()) void registerBrowserPush().catch(() => {});
    };

    sync();
    window.addEventListener("focus", sync);
    void subscribeToBrowserPush((payload) => {
      if (!active || !browserPushEnabled()) return;
      dispatch(refreshUnreadCount());
      if (window.location.pathname === "/notifications") dispatch(loadNotifications());
      const { title, options } = getPushNotificationDisplay(payload);
      void showBrowserPush(title, options).catch(() => {});
    }).then((stop) => {
      if (active) unsubscribe = stop;
      else stop();
    }).catch(() => {});

    return () => {
      active = false;
      unsubscribe?.();
      window.removeEventListener("focus", sync);
    };
  }, [dispatch, sessionToken]);

  return null;
}
