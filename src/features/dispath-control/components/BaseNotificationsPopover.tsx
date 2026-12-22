"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, Check, CheckCheck, Loader2, RefreshCw } from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  type BaseNotification,
} from "@/mini-back/infrastructure/network/notifications/notifications-api";

interface BaseNotificationsPopoverProps {
  baseId: string | null;
  /** Polling suave mientras no haya WS (ej. 30_000 ms). 0 para desactivar. */
  pollIntervalMs?: number;
}

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";

  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 1) return "ahora";
  if (diffMin < 60) return `hace ${diffMin}m`;

  const hours = Math.floor(diffMin / 60);
  if (hours < 24) return `hace ${hours}h`;

  return new Date(iso).toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function BaseNotificationsPopover({
  baseId,
  pollIntervalMs = 30_000,
}: BaseNotificationsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<BaseNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(
    async (silent = false) => {
      if (!baseId) return;
      if (!silent) setLoading(true);
      setError("");

      try {
        const data = await fetchNotifications({
          entityId: baseId,
          entityType: "DELIVERY_BASE",
          take: 30,
        });
        setItems(data || []);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "No se pudieron cargar las notificaciones.",
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [baseId],
  );

  useEffect(() => {
    if (!baseId) return;

    void loadNotifications(false);

    if (!pollIntervalMs || pollIntervalMs <= 0) return;
    const id = window.setInterval(() => {
      void loadNotifications(true);
    }, pollIntervalMs);

    return () => window.clearInterval(id);
  }, [baseId, pollIntervalMs, loadNotifications]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const unreadCount = useMemo(
    () => items.filter((n) => !n.isRead).length,
    [items],
  );

  async function handleMarkOneRead(id: string) {
    if (busyId) return;
    setBusyId(id);
    setError("");

    try {
      await markNotificationAsRead(id);
      setItems((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo marcar como leída.",
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkAllRead() {
    if (!baseId || markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setError("");

    try {
      await markAllNotificationsAsRead(baseId, "DELIVERY_BASE");
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron marcar todas como leídas.",
      );
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications(true);
        }}
        aria-label="Notificaciones"
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-cyan-400 px-1 text-[10px] font-bold tabular-nums text-zinc-950 ring-2 ring-[#090d14]">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Centro de notificaciones de base"
          className="fixed inset-x-3 top-16 z-50 max-h-[75dvh] overflow-hidden rounded-2xl border border-white/10 bg-[#0d131f] text-zinc-100 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
        >
          {/* Encabezado */}
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white">
                Notificaciones
              </span>
              <span className="rounded-md bg-cyan-400/15 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-cyan-300">
                {unreadCount} sin leer
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void loadNotifications(false)}
                disabled={loading || !baseId}
                title="Actualizar"
                aria-label="Actualizar notificaciones"
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
              >
                <RefreshCw
                  size={14}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                disabled={markingAll || unreadCount === 0}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-cyan-300 transition hover:bg-cyan-400/10 disabled:opacity-40"
              >
                {markingAll ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <CheckCheck size={13} />
                )}
                Leer todas
              </button>
            </div>
          </div>

          {/* Cuerpo */}
          <div className="max-h-[60dvh] divide-y divide-white/[0.06] overflow-y-auto">
            {!baseId && (
              <p className="px-4 py-6 text-center text-xs text-zinc-400">
                No hay una base configurada para consultar avisos.
              </p>
            )}

            {baseId && loading && items.length === 0 && (
              <div className="flex items-center justify-center gap-2 px-4 py-8 text-xs text-zinc-400">
                <Loader2 size={15} className="animate-spin" />
                Cargando notificaciones...
              </div>
            )}

            {error && (
              <p className="px-4 py-3 text-xs text-red-400">{error}</p>
            )}

            {baseId && !loading && items.length === 0 && !error && (
              <p className="px-4 py-8 text-center text-xs text-zinc-500">
                Sin notificaciones por el momento.
              </p>
            )}

            {items.map((item) => {
              const isHigh = item.priority === "HIGH";
              const isBusy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-2.5 px-3.5 py-2.5 transition ${
                    item.isRead
                      ? "bg-transparent opacity-70"
                      : isHigh
                        ? "bg-amber-500/[0.07]"
                        : "bg-cyan-400/[0.04]"
                  }`}
                >
                  <button
                    type="button"
                    disabled={item.isRead || isBusy}
                    onClick={() => void handleMarkOneRead(item.id)}
                    className="min-w-0 flex-1 text-left disabled:cursor-default"
                  >
                    <div className="flex items-center gap-1.5">
                      {!item.isRead && (
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                            isHigh ? "bg-amber-400" : "bg-cyan-400"
                          }`}
                        />
                      )}
                      <p className="truncate text-xs font-semibold text-white">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] tabular-nums text-zinc-500">
                        {formatRelativeTime(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-300">
                      {item.message}
                    </p>
                  </button>

                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => void handleMarkOneRead(item.id)}
                      disabled={isBusy}
                      title="Marcar como leída"
                      aria-label="Marcar como leída"
                      className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200 disabled:opacity-40"
                    >
                      {isBusy ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <Check size={12} />
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}