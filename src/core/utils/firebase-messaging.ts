import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
} from "firebase/messaging";

export interface FcmClientConfig {
  readonly apiKey: string;
  readonly authDomain: string;
  readonly projectId: string;
  readonly storageBucket?: string;
  readonly messagingSenderId: string;
  readonly appId: string;
  readonly vapidKey: string;
}

export function getFcmClientConfig(): FcmClientConfig | null {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  const authDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const messagingSenderId =
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim();
  const appId = process.env.NEXT_PUBLIC_FIREBASE_APP_ID?.trim();
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY?.trim();
  const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim();

  if (
    !apiKey ||
    !authDomain ||
    !projectId ||
    !messagingSenderId ||
    !appId ||
    !vapidKey
  ) {
    return null;
  }

  return {
    apiKey,
    authDomain,
    projectId,
    messagingSenderId,
    appId,
    vapidKey,
    ...(storageBucket ? { storageBucket } : {}),
  };
}

export function isFcmClientConfigured(): boolean {
  return getFcmClientConfig() !== null;
}

function getOrInitFirebaseApp(config: FcmClientConfig): FirebaseApp {
  const existing = getApps()[0];
  if (existing) {
    return existing;
  }
  return initializeApp({
    apiKey: config.apiKey,
    authDomain: config.authDomain,
    projectId: config.projectId,
    messagingSenderId: config.messagingSenderId,
    appId: config.appId,
    ...(config.storageBucket ? { storageBucket: config.storageBucket } : {}),
  });
}

async function getClientMessaging(): Promise<{
  messaging: Messaging;
  vapidKey: string;
} | null> {
  if (typeof window === "undefined") {
    return null;
  }
  const config = getFcmClientConfig();
  if (!config) {
    return null;
  }
  const supported = await isSupported();
  if (!supported) {
    return null;
  }
  const app = getOrInitFirebaseApp(config);
  return {
    messaging: getMessaging(app),
    vapidKey: config.vapidKey,
  };
}

export type RequestFcmTokenResult =
  | { readonly ok: true; readonly token: string }
  | {
      readonly ok: false;
      readonly reason:
        | "NOT_CONFIGURED"
        | "UNSUPPORTED"
        | "PERMISSION_DENIED"
        | "FAILED";
      readonly message?: string;
    };

export async function requestBrowserFcmToken(): Promise<RequestFcmTokenResult> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { ok: false, reason: "UNSUPPORTED" };
  }

  const config = getFcmClientConfig();
  if (!config) {
    return { ok: false, reason: "NOT_CONFIGURED" };
  }

  const supported = await isSupported();
  if (!supported || !("serviceWorker" in navigator)) {
    return { ok: false, reason: "UNSUPPORTED" };
  }

  const permission = await window.Notification.requestPermission();
  if (permission !== "granted") {
    return { ok: false, reason: "PERMISSION_DENIED" };
  }

  try {
    const swParams = new URLSearchParams({
      apiKey: config.apiKey,
      authDomain: config.authDomain,
      projectId: config.projectId,
      messagingSenderId: config.messagingSenderId,
      appId: config.appId,
      ...(config.storageBucket ? { storageBucket: config.storageBucket } : {}),
    });
    const registration = await navigator.serviceWorker.register(
      `/firebase-messaging-sw.js?${swParams.toString()}`
    );

    const ctx = await getClientMessaging();
    if (!ctx) {
      return { ok: false, reason: "UNSUPPORTED" };
    }

    const token = await getToken(ctx.messaging, {
      vapidKey: ctx.vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) {
      return {
        ok: false,
        reason: "FAILED",
        message: "FCM token kosong dari browser.",
      };
    }
    return { ok: true, token };
  } catch (error) {
    return {
      ok: false,
      reason: "FAILED",
      message: error instanceof Error ? error.message : "Gagal meminta token FCM.",
    };
  }
}

export async function subscribeForegroundFcmMessages(
  onReceive: (payload: MessagePayload) => void
): Promise<() => void> {
  const ctx = await getClientMessaging();
  if (!ctx) {
    return () => {};
  }
  return onMessage(ctx.messaging, onReceive);
}
