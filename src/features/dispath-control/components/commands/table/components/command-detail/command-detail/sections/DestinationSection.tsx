
"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Loader2,
  MapPin,
  RotateCcw,
  Save,
} from "lucide-react";

import type { DestinationSectionProps } from "../types";
import { DestinationAddress } from "./destination/DestinationAddress";
import { DestinationDistance } from "./destination/DestinationDistance";
import { DestinationPricing } from "./destination/DestinationPricing";
import { DestinationNotes } from "./destination/DestinationNotes";
import { DestinationPaymentAmount } from "./destination/DestinationPaymentAmount";

import { formatMoney } from "../utils";
import { fetchDeliveryStopDestinationApi } from "@/mini-back/infrastructure/network/delivery-stop/delivery-stop-api";

type SaveStatus = "idle" | "saving" | "updated";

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
    deliveryCompanyId,
    paymentAmount,
    onPaymentAmountChange,
    onSaveLogistics,
    onAddressChange,
    onDistanceChange,
    onQuotedCostChange,
    onNotesChange,
    onReset,
    onKeyDown,
    onLocationFound,
    addressInputRef,
  } = props;

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [destinationConfirmed, setDestinationConfirmed] = useState(false);

  const [selectedNode, setSelectedNode] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleAddressChange = (value: string) => {
    onAddressChange(value);
    setDestinationConfirmed(false);
    setSelectedNode(null);
  };

  const handleLocationFound = (
    nextLocation: { latitude: number; longitude: number } | null,
  ) => {
    onLocationFound(nextLocation);
    setDestinationConfirmed(false);

    if (!nextLocation) {
      setSelectedNode(null);
    }
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setSubmitError(null);

    if (!item.stopId || !deliveryCompanyId || saveStatus === "saving") {
      return;
    }

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
    }

    setSaveStatus("saving");

    try {
      await fetchDeliveryStopDestinationApi({
        stopId: item.stopId,
        deliveryCompanyId,
        address,
        latitude: location?.latitude ?? null,
        longitude: location?.longitude ?? null,
        distanceKm:
          distanceKm !== "" ? Number(distanceKm) : null,
        quotedCost:
          quotedCost !== "" ? Number(quotedCost) : null,
        paymentAmount:
          paymentAmount !== "" && paymentAmount != null
            ? Number(paymentAmount)
            : null,
        notes: commandNotes ?? null,
        actorType: "DISPATCHER",
      });

      setSaveStatus("updated");

      resetTimerRef.current = setTimeout(() => {
        setSaveStatus("idle");
      }, 2000);
    } catch (error) {
      setSaveStatus("idle");

      setSubmitError(
        error instanceof Error && error.message
          ? error.message
          : "No se pudo actualizar la información. Intentá de nuevo.",
      );
    }
  };

  const visibleError = validationError || submitError;
  const isSaving = saveStatus === "saving";
  const isUpdated = saveStatus === "updated";

  return (
    <form
      id="command-logistics-form"
      onSubmit={handleSubmit}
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
              onClick={() => {
                onReset();
                setDestinationConfirmed(false);
                setSelectedNode(null);
              }}
              disabled={isSaving}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200 disabled:opacity-50"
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
        onChange={handleAddressChange}
        onLocationFound={handleLocationFound}
        location={location}
        selectedNodeId={selectedNode?.id ?? null}
        onNodeSelect={(id, name) => {
          setSelectedNode(
            id && name ? { id, name } : null,
          );
        }}
        confirmed={destinationConfirmed}
        onConfirm={setDestinationConfirmed}
      />

      {selectedNode && (
        <div className="flex items-center gap-2 rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-2.5 py-2">
          <MapPin size={13} className="text-cyan-300" />

          <span className="text-[11px] text-zinc-300">
            Nodo detectado:{" "}
            <strong className="text-cyan-200">
              {selectedNode.name}
            </strong>
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <DestinationDistance
          value={distanceKm}
          onChange={onDistanceChange}
          onPriceCalculated={(price) =>
            onQuotedCostChange(price ?? "")
          }
        />

        <DestinationPricing
          value={quotedCost}
          onChange={onQuotedCostChange}
        />

        <DestinationPaymentAmount
          value={paymentAmount}
          onChange={onPaymentAmountChange}
        />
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

      <DestinationNotes
        value={commandNotes}
        onChange={onNotesChange}
      />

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

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-3">
        <span className="text-[10px] text-zinc-500">
          {isSaving
            ? "Guardando cambios..."
            : isUpdated
              ? "Destino y tarifa actualizados"
              : hasChanges
                ? "Tenés cambios pendientes de guardar"
                : "Todos los cambios están guardados"}
        </span>

        <button
          type="submit"
          disabled={isSaving}
          className={`
            inline-flex shrink-0 items-center justify-center gap-1.5
            rounded-lg px-3.5 py-2
            text-xs font-bold
            transition-colors
            disabled:cursor-not-allowed
            disabled:bg-zinc-700
            disabled:text-zinc-400
            ${
              isUpdated
                ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                : "bg-cyan-500 text-slate-950 hover:bg-cyan-400"
            }
          `}
        >
          {isSaving ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Guardando...
            </>
          ) : isUpdated ? (
            <>
              <Check size={14} />
              Actualizado
            </>
          ) : (
            <>
              <Save size={14} />
              Guardar cambios
            </>
          )}
        </button>
      </div>

      {visibleError && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-rose-400">
          <AlertCircle size={14} />
          {visibleError}
        </p>
      )}
    </form>
  );
}
