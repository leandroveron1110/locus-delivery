"use client";

import { Check, Copy, Store, X } from "lucide-react";
import type { DeliveryCommandListItem } from "@/features/dispath-control/types";
import { statusLabels, statusStyles } from "../constants";
import { formatMoney, formatTimeShort, getEffectiveStatus } from "../utils";

interface Props {
  item: DeliveryCommandListItem;
  quotedCost: string;
  copiedId: boolean;
  onCopy: () => void;
  onClose: () => void;
}

export function CommandHeader({
  item,
  quotedCost,
  copiedId,
  onCopy,
  onClose,
}: Props) {
  const status = getEffectiveStatus(item);
  const parsedCost = quotedCost.trim() === "" ? null : Number(quotedCost.trim().replace(",", "."));
  const displayCost =
    quotedCost.trim() !== "" && Number.isFinite(parsedCost) && parsedCost! >= 0
      ? parsedCost
      : item.quotedCost;

  return (
    <header className="shrink-0 space-y-2 border-b border-white/[0.08] px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="font-mono text-sm font-bold text-white">
            #{item.commandId.slice(0, 8)}
          </span>
          <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${
            statusStyles[status] ?? "border-white/10 bg-white/5 text-zinc-300"
          }`}>
            {statusLabels[status] ?? status}
          </span>
          <span className="text-[11px] text-zinc-400">
            {formatTimeShort(item.createdAt)} ·{" "}
            <strong className="font-semibold text-cyan-300">
              {formatMoney(displayCost)}
            </strong>
          </span>
          <button
            type="button"
            onClick={onCopy}
            title="Copiar ID completo"
            className="inline-flex items-center gap-1 rounded border border-white/10 px-1.5 py-0.5 text-[10px] text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200"
          >
            {copiedId ? (
              <><Check size={11} className="text-emerald-400" />Copiado</>
            ) : (
              <><Copy size={11} />ID</>
            )}
          </button>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar panel"
          className="rounded-lg border border-white/10 p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white"
        >
          <X size={16} />
        </button>
      </div>

      <div className="rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2">
        <div className="flex items-start gap-2">
          <Store size={15} className="mt-0.5 shrink-0 text-cyan-400" />
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-bold leading-snug text-white">
              {item.origin.address}
            </p>
            <p className="mt-0.5 break-words text-[11px] text-zinc-400">
              {item.origin.name}
              {(item.origin.nodeName || item.origin.nodeCode) && (
                <span className="text-zinc-500">
                  {" · "}{item.origin.nodeName ?? "Nodo"}
                  {item.origin.nodeCode ? ` (${item.origin.nodeCode})` : ""}
                </span>
              )}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
