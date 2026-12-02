import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";
import { logServerEvent } from "@/server/shared/logging/server-logger";

export interface FcmPushPayload {
  readonly title: string;
  readonly body: string;
  readonly targetUrl?: string | null;
  readonly data?: Record<string, string>;
}

export interface FcmDispatchResult {
  readonly configured: boolean;
  readonly sentCount: number;
  readonly invalidTokens: readonly string[];
}

const INVALID_TOKEN_CODES = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

function getFirebaseAdminApp(): App | null {
  const existing = getApps()[0];
  if (existing) {
    return existing;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY?.trim();

  if (!projectId || !clientEmail || !privateKeyRaw) {
    return null;
  }

  const privateKey = privateKeyRaw.replace(/\\n/g, "\n");

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      privateKey,
    }),
  });
}

function getFirebaseMessaging(): Messaging | null {
  const app = getFirebaseAdminApp();
  if (!app) {
    return null;
  }
  return getMessaging(app);
}

function normalizeWebpushLink(targetUrl?: string | null): string | undefined {
  const trimmed = targetUrl?.trim();
  if (!trimmed) return undefined;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/id/") ||
    trimmed.startsWith("/en/") ||
    trimmed.startsWith("/zh/")
  ) {
    return trimmed;
  }
  return `/id${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

export class FcmNotificationService {
  public isConfigured(): boolean {
    return Boolean(
      process.env.FIREBASE_PROJECT_ID?.trim() &&
        process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
        process.env.FIREBASE_PRIVATE_KEY?.trim()
    );
  }

  public async sendToTokens(
    tokens: readonly string[],
    payload: FcmPushPayload
  ): Promise<FcmDispatchResult> {
    if (tokens.length === 0) {
      return { configured: this.isConfigured(), sentCount: 0, invalidTokens: [] };
    }

    const messaging = getFirebaseMessaging();
    if (!messaging) {
      logServerEvent("warn", "fcm.not_configured", {
        tokenCount: tokens.length,
      });
      return { configured: false, sentCount: 0, invalidTokens: [] };
    }

    try {
      const response = await messaging.sendEachForMulticast({
        tokens: [...tokens],
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: {
          ...(payload.data ?? {}),
          ...(payload.targetUrl ? { targetUrl: payload.targetUrl } : {}),
        },
        webpush: normalizeWebpushLink(payload.targetUrl)
          ? {
              fcmOptions: {
                link: normalizeWebpushLink(payload.targetUrl) as string,
              },
            }
          : undefined,
      });

      const invalidTokens: string[] = [];
      response.responses.forEach((res, idx) => {
        if (!res.success && res.error && INVALID_TOKEN_CODES.has(res.error.code)) {
          const badToken = tokens[idx];
          if (badToken) {
            invalidTokens.push(badToken);
          }
        }
      });

      return {
        configured: true,
        sentCount: response.successCount,
        invalidTokens,
      };
    } catch (error) {
      logServerEvent("error", "fcm.send_failed", {
        message: error instanceof Error ? error.message : "Unknown FCM error",
      });
      return { configured: true, sentCount: 0, invalidTokens: [] };
    }
  }
}

export const fcmNotificationService = new FcmNotificationService();
