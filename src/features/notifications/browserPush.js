import apiClient from "../../api/apiClient.js";
import { firebaseConfig, pushConfigured, vapidKey } from "./firebaseConfig.js";
import messagingWorkerUrl from "./firebaseMessagingWorker.js?worker&url";

const tokenKey = "maintai-browser-push-token";
let registrationRequest;
let unregisterRequest;
let messagingRequest;

export function hasBrowserPush() {
  return pushConfigured && window.isSecureContext && "Notification" in window
    && "serviceWorker" in navigator && "PushManager" in window;
}

export function browserPushEnabled() {
  return hasBrowserPush() && Notification.permission === "granted" && Boolean(localStorage.getItem(tokenKey));
}

function loadMessaging() {
  messagingRequest ??= Promise.all([import("firebase/app"), import("firebase/messaging")])
    .then(async ([app, fcm]) => {
      if (!(await fcm.isSupported())) throw new Error("This browser does not support push notifications.");
      return { ...fcm, messaging: fcm.getMessaging(app.initializeApp(firebaseConfig)) };
    }).catch((error) => {
      messagingRequest = undefined;
      throw error;
    });
  return messagingRequest;
}

async function getWorker() {
  const registration = await navigator.serviceWorker.register(messagingWorkerUrl, { type: "module" });
  if (registration.active) return registration;

  const worker = registration.installing || registration.waiting;
  if (!worker) throw new Error("The notification worker could not start.");

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error("The notification worker did not start in time.")), 10000);
    function finish(error) {
      clearTimeout(timer);
      worker.removeEventListener("statechange", handleState);
      if (error) reject(error);
      else resolve();
    }
    function handleState() {
      if (worker.state === "activated") finish();
      if (worker.state === "redundant") finish(new Error("The notification worker failed to start."));
    }
    worker.addEventListener("statechange", handleState);
    handleState();
  });
  return registration;
}

export function registerBrowserPush() {
  if (unregisterRequest) return Promise.reject(new Error("Sign-out is in progress."));
  if (registrationRequest) return registrationRequest;

  registrationRequest = (async () => {
    const { messaging, getToken } = await loadMessaging();
    const worker = await getWorker();
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: worker });
    if (!token) throw new Error("Firebase did not return a browser registration token.");

    const previous = localStorage.getItem(tokenKey);
    if (previous && previous !== token) {
      await apiClient.delete("/users/device-token", { data: { token: previous } });
    }
    await apiClient.post("/users/device-token", { token, platform: "web" });
    localStorage.setItem(tokenKey, token);
  })().finally(() => { registrationRequest = undefined; });

  return registrationRequest;
}

export function unregisterBrowserPush() {
  if (unregisterRequest) return unregisterRequest;

  unregisterRequest = (async () => {
    await registrationRequest?.catch(() => {});
    const token = localStorage.getItem(tokenKey);
    if (!token) return;

    await apiClient.delete("/users/device-token", { data: { token } });
    localStorage.removeItem(tokenKey);

    try {
      const registration = await navigator.serviceWorker.getRegistration(messagingWorkerUrl);
      (await registration?.getNotifications())?.forEach((notification) => notification.close());
      const { messaging, deleteToken } = await loadMessaging();
      await deleteToken(messaging);
    } catch {
      // The backend has already stopped sending to this device.
    }
  })().finally(() => { unregisterRequest = undefined; });

  return unregisterRequest;
}

export async function subscribeToBrowserPush(onNotification) {
  const { messaging, onMessage } = await loadMessaging();
  return onMessage(messaging, onNotification);
}

export async function showBrowserPush(title, options) {
  const registration = await navigator.serviceWorker.getRegistration(messagingWorkerUrl);
  await registration?.showNotification(title, options);
}
