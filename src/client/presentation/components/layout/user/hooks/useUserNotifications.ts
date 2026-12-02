"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getService } from "@/core/di/container";
import { NOTIFICATION_USECASE_TOKEN } from "@/core/di/tokens";
import { audioEngine } from "@/core/utils/audio-synth";
import {
  isFcmClientConfigured,
  requestBrowserFcmToken,
  subscribeForegroundFcmMessages,
} from "@/core/utils/firebase-messaging";
import type {
  NotificationEntity,
  NotificationTokenEntity,
} from "@/client/domain/notification/entity/notification_entity";

const NOTIFICATIONS_PAGE_SIZE = 25;

export interface UseUserNotificationsResult {
  readonly notifications: readonly NotificationEntity[];
  readonly unreadCount: number;
  readonly total: number;
  readonly hasMore: boolean;
  readonly tokens: readonly NotificationTokenEntity[];
  readonly isLoading: boolean;
  readonly isLoadingMore: boolean;
  readonly isRegisteringToken: boolean;
  readonly fcmConfigured: boolean;
  readonly statusMessage: string | null;
  readonly errorMessage: string | null;
  readonly refresh: () => Promise<void>;
  readonly loadMore: () => Promise<void>;
  readonly markAsRead: (id: string) => Promise<void>;
  readonly markAllAsRead: () => Promise<void>;
  readonly enableBrowserPush: () => Promise<void>;
  readonly deactivateToken: (id: string) => Promise<void>;
  readonly deleteToken: (id: string) => Promise<void>;
}

function detectDeviceLabel(): string {
  if (typeof navigator === "undefined") {
    return "Web Browser";
  }
  const ua = navigator.userAgent;
  if (ua.includes("Edg")) return "Microsoft Edge";
  if (ua.includes("Chrome")) return "Google Chrome";
  if (ua.includes("Firefox")) return "Mozilla Firefox";
  if (ua.includes("Safari")) return "Safari";
  return "Web Browser";
}

export function useUserNotifications(): UseUserNotificationsResult {
  const [notifications, setNotifications] = useState<
    readonly NotificationEntity[]
  >([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [tokens, setTokens] = useState<readonly NotificationTokenEntity[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [isRegisteringToken, setIsRegisteringToken] =
    useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const hasInitializedRef = useRef<boolean>(false);
  const pageRef = useRef<number>(1);
  const knownIdsRef = useRef<Set<string>>(new Set());
  const fcmConfigured = isFcmClientConfigured();

  const refresh = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    try {
      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      const [feed, tokenList] = await Promise.all([
        useCase.getNotifications(1, NOTIFICATIONS_PAGE_SIZE),
        useCase.listTokens(),
      ]);

      const hasNewUnread =
        hasInitializedRef.current &&
        feed.items.some(
          (item) => !item.isRead && !knownIdsRef.current.has(item.id)
        );

      for (const item of feed.items) {
        knownIdsRef.current.add(item.id);
      }
      hasInitializedRef.current = true;

      if (hasNewUnread) {
        audioEngine.playNotificationPing();
      }

      setNotifications((prev) => {
        if (pageRef.current <= 1 || prev.length === 0) {
          return feed.items;
        }
        const firstPageIds = new Set(feed.items.map((item) => item.id));
        const olderItems = prev.filter((item) => !firstPageIds.has(item.id));
        return [...feed.items, ...olderItems];
      });
      setUnreadCount(feed.unreadCount);
      setTotal(feed.total);
      setTokens(tokenList);
    } catch {
      // Silent fallback if user is not authenticated yet
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadMore = useCallback(async (): Promise<void> => {
    if (isLoadingMore || notifications.length >= total) {
      return;
    }
    setIsLoadingMore(true);
    setErrorMessage(null);
    try {
      const nextPage = pageRef.current + 1;
      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      const feed = await useCase.getNotifications(
        nextPage,
        NOTIFICATIONS_PAGE_SIZE
      );
      for (const item of feed.items) {
        knownIdsRef.current.add(item.id);
      }
      pageRef.current = feed.page;
      setNotifications((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const nextItems = feed.items.filter(
          (item) => !existingIds.has(item.id)
        );
        return [...prev, ...nextItems];
      });
      setUnreadCount(feed.unreadCount);
      setTotal(feed.total);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Gagal memuat notifikasi lainnya."
      );
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, notifications.length, total]);

  useEffect(() => {
    void refresh();
    const intervalId = window.setInterval(() => {
      void refresh();
    }, 30_000);

    const handleRefreshEvent = (): void => {
      void refresh();
    };
    window.addEventListener("nusa:notifications:refresh", handleRefreshEvent);

    let unsubscribeFcm: () => void = () => {};
    void subscribeForegroundFcmMessages(() => {
      void refresh();
    }).then((unsub) => {
      unsubscribeFcm = unsub;
    });

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("nusa:notifications:refresh", handleRefreshEvent);
      unsubscribeFcm();
    };
  }, [refresh]);

  const markAsRead = async (id: string): Promise<void> => {
    try {
      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      const updated = await useCase.markAsRead(id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? updated : item))
      );
      setUnreadCount((prev) => Math.max(prev - 1, 0));
    } catch {
      // ignore
    }
  };

  const markAllAsRead = async (): Promise<void> => {
    try {
      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      await useCase.markAllAsRead();
      const now = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) => ({ ...item, isRead: true, readAt: item.readAt ?? now }))
      );
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const enableBrowserPush = async (): Promise<void> => {
    setIsRegisteringToken(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const result = await requestBrowserFcmToken();
      if (!result.ok) {
        if (result.reason === "NOT_CONFIGURED") {
          setErrorMessage(
            "Konfigurasi NEXT_PUBLIC_FIREBASE_* belum diisi di .env."
          );
        } else if (result.reason === "PERMISSION_DENIED") {
          setErrorMessage(
            "Izin notifikasi browser ditolak. Aktifkan izin notifikasi di pengaturan browser."
          );
        } else if (result.reason === "UNSUPPORTED") {
          setErrorMessage("Browser ini tidak mendukung Web Push FCM.");
        } else {
          setErrorMessage(result.message ?? "Gagal mengambil token FCM.");
        }
        return;
      }

      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      await useCase.registerToken({
        token: result.token,
        platform: "WEB",
        deviceLabel: detectDeviceLabel(),
      });
      setStatusMessage("Token FCM berhasil disimpan untuk perangkat ini.");
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal mendaftarkan token FCM."
      );
    } finally {
      setIsRegisteringToken(false);
    }
  };

  const deactivateToken = async (id: string): Promise<void> => {
    setErrorMessage(null);
    try {
      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      await useCase.deactivateToken(id);
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menonaktifkan token."
      );
    }
  };

  const deleteToken = async (id: string): Promise<void> => {
    setErrorMessage(null);
    try {
      const useCase = getService(NOTIFICATION_USECASE_TOKEN);
      await useCase.deleteToken(id);
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Gagal menghapus token."
      );
    }
  };

  return {
    notifications,
    unreadCount,
    total,
    hasMore: notifications.length < total,
    tokens,
    isLoading,
    isLoadingMore,
    isRegisteringToken,
    fcmConfigured,
    statusMessage,
    errorMessage,
    refresh,
    loadMore,
    markAsRead,
    markAllAsRead,
    enableBrowserPush,
    deactivateToken,
    deleteToken,
  };
}
