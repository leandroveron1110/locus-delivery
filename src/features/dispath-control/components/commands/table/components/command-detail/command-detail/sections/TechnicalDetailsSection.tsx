"use client";

import { useEffect } from "react";
import { Ban, ChevronDown, ChevronUp } from "lucide-react";
import type { DeliveryCommandListItem } from "@/features/dispath-control/types";
import { inputCls, statusLabels } from "../constants";
import { formatCoords, formatDateFull } from "../utils";

interface Props {
  item: DeliveryCommandListItem;
  expanded: boolean;
  cancelMode: boolean;
  cancelReason: string;
  canCancel: boolean;
  cancelInputRef: React.RefObject<HTMLInputElement | null>;
  onToggle: () => void;
  onCancelMode: () => void;
  onCancelReasonChange: (value: string) => void;
  onCancelModeClose: () => void;
  onConfirmCancel: (event: React.FormEvent<HTMLFormElement>) => void;
}

export function TechnicalDetailsSection({
  item, expanded, cancelMode, cancelReason, canCancel, cancelInputRef,
  onToggle, onCancelMode, onCancelReasonChange, onCancelModeClose,
  onConfirmCancel,
}: Props) {
  useEffect(() => {
    if (!cancelMode) return;
    const timer = window.setTimeout(() => cancelInputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [cancelMode, cancelInputRef]);

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.015]">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-medium text-zinc-400 hover:text-zinc-200"
      >
        <span>Datos técnicos y acciones puntuales</span>
        {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {expanded && (
        <div className="space-y-3 border-t border-white/[0.06] px-3.5 py-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[10px] uppercase text-zinc-500">Logística / Negocio</span>
              <p className="mt-0.5 text-zinc-300">
                {statusLabels[item.logisticsStatus] ?? item.logisticsStatus} /{" "}
                {statusLabels[item.businessStatus] ?? item.businessStatus}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-500">Parada (stopId)</span>
              <p className="mt-0.5 font-mono text-zinc-300">
                {item.stopId ? item.stopId.slice(0, 8) : "Sin parada"}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-500">Coord. origen</span>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                {formatCoords(item.origin.latitude, item.origin.longitude)}
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase text-zinc-500">Coord. destino</span>
              <p className="mt-0.5 font-mono text-[11px] text-zinc-400">
                {formatCoords(item.destination?.latitude, item.destination?.longitude)}
              </p>
            </div>
            <div className="col-span-2">
              <span className="text-[10px] uppercase text-zinc-500">Recibido / Actualizado</span>
              <p className="mt-0.5 text-[11px] text-zinc-400">
                {formatDateFull(item.createdAt)} · {formatDateFull(item.updatedAt)}
              </p>
            </div>
          </div>

          {canCancel && (
            <div className="border-t border-white/[0.06] pt-3">
              {!cancelMode ? (
                <button
                  type="button"
                  onClick={onCancelMode}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <Ban size={12} />Cancelar pedido
                </button>
              ) : (
                <form
                  onSubmit={onConfirmCancel}
                  className="flex flex-col gap-2 rounded-lg border border-rose-500/30 bg-rose-950/30 p-2.5 sm:flex-row sm:items-center"
                >
                  <input
                    ref={cancelInputRef}
                    type="text"
                    value={cancelReason}
                    onChange={(e) => onCancelReasonChange(e.target.value)}
                    placeholder="Motivo de cancelación (opcional)"
                    className={`${inputCls} h-9 flex-1`}
                  />
                  <div className="flex shrink-0 gap-1.5">
                    <button type="button" onClick={onCancelModeClose} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.05]">
                      No
                    </button>
                    <button type="submit" className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-400">
                      Confirmar baja
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
