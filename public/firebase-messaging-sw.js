/* global importScripts, firebase, clients */
importScripts("https://www.gstatic.com/firebasejs/11.6.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.6.1/firebase-messaging-compat.js");

(function initSw() {
  const params = new URL(self.location.href).searchParams;
  const apiKey = params.get("apiKey");
  const authDomain = params.get("authDomain");
  const projectId = params.get("projectId");
  const messagingSenderId = params.get("messagingSenderId");
  const appId = params.get("appId");
  const storageBucket = params.get("storageBucket");

  if (!apiKey || !projectId || !messagingSenderId || !appId) {
    return;
  }

  firebase.initializeApp({
    apiKey,
    authDomain: authDomain || undefined,
    projectId,
    messagingSenderId,
    appId,
    storageBucket: storageBucket || undefined,
  });

  const messaging = firebase.messaging();

  function normalizeTargetUrl(rawUrl) {
    const target = typeof rawUrl === "string" && rawUrl.trim() ? rawUrl.trim() : "/id/user/forum";
    if (
      target.startsWith("http://") ||
      target.startsWith("https://") ||
      target.startsWith("/id/") ||
      target.startsWith("/en/") ||
      target.startsWith("/zh/")
    ) {
      return target;
    }
    return `/id${target.startsWith("/") ? target : `/${target}`}`;
  }

  messaging.onBackgroundMessage((payload) => {
    const title = payload.notification?.title || "Nusa Warrior Forum";
    const options = {
      body: payload.notification?.body || "Ada aktivitas baru di forum.",
      icon: "/favicon.ico",
      data: {
        targetUrl: normalizeTargetUrl(payload.data?.targetUrl),
      },
    };
    self.registration.showNotification(title, options);
  });

  self.addEventListener("notificationclick", (event) => {
    event.notification.close();
    const targetUrl = normalizeTargetUrl(event.notification?.data?.targetUrl);
    event.waitUntil(
      clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
        for (const client of windowClients) {
          if ("focus" in client) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
        return clients.openWindow(targetUrl);
      })
    );
  });
})();
