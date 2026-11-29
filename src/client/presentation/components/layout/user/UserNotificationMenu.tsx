"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Copy,
  KeyRound,
  PowerOff,
  Trash2,
} from "lucide-react";
import { ROUTES } from "@/core/constants/routes";
import { NOTIFICATION_MESSAGE_KEYS } from "@/core/constants/translator-keys";
import { useTranslator } from "@/core/translator";
import type { TranslationValues } from "@/core/translator/translator";
import type { NotificationEntity } from "@/client/domain/notification/entity/notification_entity";
import { useUserNotifications } from "./hooks/useUserNotifications";

function formatShortToken(token: string): string {
  if (token.length <= 18) return token;
  return `${token.slice(0, 10)}...${token.slice(-6)}`;
}

function resolveNotificationContent(
  item: NotificationEntity,
  t: (key: string, values?: TranslationValues) => string
): { title: string; body: string } {
  const actor =
    item.actor?.name ?? t(NOTIFICATION_MESSAGE_KEYS.DEFAULT_ACTOR_NAME);
  const topic =
    item.post?.title ?? t(NOTIFICATION_MESSAGE_KEYS.UNTITLED_TOPIC);

  if (item.title === NOTIFICATION_MESSAGE_KEYS.FORUM_REPLY_TITLE) {
    return {
      title: t(NOTIFICATION_MESSAGE_KEYS.FORUM_REPLY_TITLE, { actor }),
      body: t(NOTIFICATION_MESSAGE_KEYS.FORUM_REPLY_BODY, {
        preview: item.body,
        topic,
      }),
    };
  }

  if (item.title === NOTIFICATION_MESSAGE_KEYS.FORUM_COMMENT_TITLE) {
    return {
      title: t(NOTIFICATION_MESSAGE_KEYS.FORUM_COMMENT_TITLE, { actor }),
      body: t(NOTIFICATION_MESSAGE_KEYS.FORUM_COMMENT_BODY, {
        preview: item.body,
        topic,
      }),
    };
  }

  return { title: item.title, body: item.body };
}

export function UserNotificationMenu(): React.ReactElement {
  const router = useRouter();
  const { locale, t } = useTranslator();
  const dateLocale =
    locale === "en" ? "en-US" : locale === "zh" ? "zh-CN" : "id-ID";
  const {
    notifications,
    unreadCount,
    hasMore,
    tokens,
    isLoadingMore,
    isRegisteringToken,
    fcmConfigured,
    statusMessage,
    errorMessage,
    loadMore,
    markAsRead,
    markAllAsRead,
    enableBrowserPush,
    deactivateToken,
    deleteToken,
  } = useUserNotifications();

  const [openPanel, setOpenPanel] = useState<"notifications" | "tokens" | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent): void => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenPanel(null);
      }
    };
    const handleEscape = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpenPanel(null);
      }
    };
    if (openPanel) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [openPanel]);

  const activeTokenCount = tokens.filter((item) => item.isActive).length;

  const handleOpenNotification = async (
    item: NotificationEntity
  ): Promise<void> => {
    await markAsRead(item.id);
    setOpenPanel(null);

    let destination = item.targetUrl?.trim() ?? "";
    if (!destination && item.postId) {
      destination = `${ROUTES.USER_FORUM(locale)}?postId=${encodeURIComponent(item.postId)}`;
    }

    if (!destination) return;

    if (item.commentId && !destination.includes("commentId=")) {
      const separator = destination.includes("?") ? "&" : "?";
      destination = `${destination}${separator}commentId=${encodeURIComponent(item.commentId)}`;
    }

    const normalized =
      destination.startsWith("/id/") ||
      destination.startsWith("/en/") ||
      destination.startsWith("/zh/")
        ? destination
        : `/${locale}${destination.startsWith("/") ? destination : `/${destination}`}`;
    router.push(normalized);
  };

  const handleCopyToken = async (id: string, token: string): Promise<void> => {
    if (typeof navigator === "undefined" || !navigator.clipboard) return;
    await navigator.clipboard.writeText(token);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div ref={containerRef} className="relative flex items-center gap-1.5">
      {/* Notification Token (FCM) Button */}
      <button
        id="user-header-fcm-token-btn"
        type="button"
        onClick={() =>
          setOpenPanel((prev) => (prev === "tokens" ? null : "tokens"))
        }
        aria-label={t("notif.tokenTitle")}
        aria-expanded={openPanel === "tokens"}
        title={t("notif.tokenTitle")}
        className={`relative inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
          activeTokenCount > 0
            ? "border-emerald/40 bg-emerald/15 text-emerald-light hover:border-emerald"
            : "border-border-base bg-surface-elevated text-cream hover:border-primary hover:text-primary-light"
        }`}
      >
        <KeyRound className="h-3.5 w-3.5" />
        <span className="hidden lg:inline font-display">
          {activeTokenCount > 0 ? "FCM" : "Token"}
        </span>
        <span
          className={`h-2 w-2 rounded-full ${
            activeTokenCount > 0 ? "bg-emerald" : "bg-amber"
          }`}
        />
      </button>

      {/* Notifications Bell Button */}
      <button
        id="user-header-notifications-btn"
        type="button"
        onClick={() =>
          setOpenPanel((prev) =>
            prev === "notifications" ? null : "notifications"
          )
        }
        aria-label={t("notif.title")}
        aria-expanded={openPanel === "notifications"}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-base bg-surface-elevated text-cream transition-colors hover:border-primary hover:text-primary-light cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 font-display text-[10px] font-bold text-fg">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown: Notifications */}
      {openPanel === "notifications" && (
        <div
          role="dialog"
          aria-label={t("notif.title")}
          className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2.5 sm:w-96 rounded-2xl border border-border-strong bg-surface-elevated p-4 shadow-2xl backdrop-blur-xl z-50"
        >
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <h3 className="font-display text-sm font-bold text-fg">
              {t("notif.title")} ({unreadCount})
            </h3>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-light hover:text-fg cursor-pointer"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                <span>{t("notif.markAllRead")}</span>
              </button>
            )}
          </div>

          {errorMessage && (
            <p className="mt-2.5 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger-light">
              {errorMessage}
            </p>
          )}

          <div className="mt-3 flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-subtle">
                {t("notif.empty")}
              </p>
            ) : (
              notifications.map((item) => {
                const content = resolveNotificationContent(item, t);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleOpenNotification(item)}
                    className={`flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      item.isRead
                        ? "border-border-subtle bg-surface-muted/60 text-muted hover:border-border-base"
                        : "border-primary/40 bg-primary/10 text-fg hover:border-primary"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-xs font-bold text-fg line-clamp-1">
                        {content.title}
                      </span>
                      {!item.isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                      )}
                    </div>
                    <p className="text-xs text-muted line-clamp-2">
                      {content.body}
                    </p>
                    <span className="text-[10px] text-subtle">
                      {new Date(item.createdAt).toLocaleString(dateLocale, {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </button>
                );
              })
            )}
            {hasMore && (
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={() => void loadMore()}
                className="mt-1 rounded-xl border border-border-subtle bg-surface-muted/60 px-3 py-2 text-xs font-semibold text-primary-light hover:border-primary hover:text-fg disabled:opacity-50 cursor-pointer"
              >
                {isLoadingMore ? t("notif.loadingMore") : t("notif.loadMore")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dropdown: FCM Notification Tokens */}
      {openPanel === "tokens" && (
        <div
          role="dialog"
          aria-label={t("notif.tokenTitle")}
          className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:right-0 sm:top-full sm:mt-2.5 sm:w-96 rounded-2xl border border-border-strong bg-surface-elevated p-4 shadow-2xl backdrop-blur-xl z-50"
        >
          <div className="border-b border-border-subtle pb-3">
            <h3 className="font-display text-sm font-bold text-fg">
              {t("notif.tokenTitle")}
            </h3>
            <p className="mt-0.5 text-[11px] text-subtle">
              {fcmConfigured
                ? "Terima notifikasi balasan forum secara real-time via FCM."
                : "Tambahkan NEXT_PUBLIC_FIREBASE_* di .env untuk mengaktifkan Web Push."}
            </p>
          </div>

          {statusMessage && (
            <p className="mt-2.5 rounded-lg border border-emerald/40 bg-emerald/10 px-3 py-2 text-xs text-emerald-light">
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p className="mt-2.5 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger-light">
              {errorMessage}
            </p>
          )}

          <button
            type="button"
            onClick={() => void enableBrowserPush()}
            disabled={isRegisteringToken}
            className="mt-3 w-full rounded-xl bg-primary px-3.5 py-2 font-display text-xs font-bold text-fg transition-colors hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
          >
            {isRegisteringToken
              ? "Mendaftarkan Token..."
              : activeTokenCount > 0
                ? t("notif.refreshToken")
                : t("notif.enablePush")}
          </button>

          <div className="mt-3 flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
            {tokens.length === 0 ? (
              <p className="py-4 text-center text-xs text-subtle">
                Belum ada token perangkat terdaftar.
              </p>
            ) : (
              tokens.map((tok) => (
                <div
                  key={tok.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border-subtle bg-surface-muted p-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-xs font-bold text-fg truncate">
                        {tok.deviceLabel || tok.platform}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                          tok.isActive
                            ? "bg-emerald/20 text-emerald-light"
                            : "bg-white/10 text-subtle"
                        }`}
                      >
                        {tok.isActive ? "AKTIF" : "NONAKTIF"}
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[10px] text-subtle truncate">
                      {formatShortToken(tok.token)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleCopyToken(tok.id, tok.token)}
                      aria-label="Salin token"
                      title={copiedId === tok.id ? "Tersalin" : "Salin token"}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border-base text-muted hover:text-fg cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {tok.isActive && (
                      <button
                        type="button"
                        onClick={() => void deactivateToken(tok.id)}
                        aria-label="Nonaktifkan token"
                        title="Nonaktifkan token"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber/30 text-amber-light hover:bg-amber/10 cursor-pointer"
                      >
                        <PowerOff className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteToken(tok.id)}
                      aria-label="Hapus token"
                      title="Hapus token"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-danger/30 text-danger-light hover:bg-danger/10 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
