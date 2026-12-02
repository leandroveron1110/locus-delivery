"use client";

import { AlertCircle, MapPin, RotateCcw } from "lucide-react";
import type { DestinationSectionProps } from "../types";
import { DestinationAddress } from "./destination/DestinationAddress";
import { DestinationDistance } from "./destination/DestinationDistance";
import { DestinationPricing } from "./destination/DestinationPricing";
import { DestinationNotes } from "./destination/DestinationNotes";
import { formatMoney } from "../utils";

export function DestinationSection(props: DestinationSectionProps) {
  const {
    item,
    address,
    distanceKm,
    quotedCost,
    commandNotes,
    hasChanges,
    validationError,
    location,
    onSaveLogistics,
    onAddressChange,
    onDistanceChange,
    onQuotedCostChange,
    onNotesChange,
    onReset,
    onSubmit,
    onKeyDown,
    onLocationFound,
    addressInputRef,
  } = props;

  return (
    <form
      id="command-logistics-form"
      onSubmit={onSubmit}
      onKeyDown={onKeyDown}
      className="space-y-3 rounded-xl border border-cyan-500/20 bg-white/[0.025] p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <MapPin size={14} className="text-rose-400" />
          <h3 className="text-xs font-bold text-white">
            Destino, distancia y tarifa
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
              Sin guardar
            </span>
          )}
          {onSaveLogistics && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
            >
              <RotateCcw size={12} />
              Deshacer
            </button>
          )}
        </div>
      </div>

      <DestinationAddress
        value={address}
        inputRef={addressInputRef}
        onChange={onAddressChange}
        onLocationFound={onLocationFound}
        location={location}
        onNodeSelect={()=> {}}
        selectedNodeId={""}
      />

      <div className="grid grid-cols-2 gap-2.5">
        <DestinationDistance value={distanceKm} onChange={onDistanceChange} />
        <DestinationPricing value={quotedCost} onChange={onQuotedCostChange} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-[11px] text-zinc-400">
        <span>
          Tarifa guardada:{" "}
          <strong className="text-zinc-200">
            {formatMoney(item.quotedCost)}
          </strong>
        </span>
        {item.paymentAmount != null && (
          <span>
            Importe pedido:{" "}
            <strong className="text-zinc-200">
              {formatMoney(item.paymentAmount)}
            </strong>
          </span>
        )}
      </div>

      <DestinationNotes value={commandNotes} onChange={onNotesChange} />

      {(item.stopFailureReason || item.commandFailureReason) && (
        <div className="rounded-lg border border-rose-500/25 bg-rose-500/10 p-2.5 text-xs text-rose-200">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle size={14} />
            Motivo de falla / rechazo
          </div>
          <p className="mt-1 text-zinc-200">
            {item.stopFailureReason ?? item.commandFailureReason}
          </p>
        </div>
      )}

      {validationError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-rose-400">
          <AlertCircle size={14} />
          {validationError}
        </p>
      )}
    </form>
  );
}
