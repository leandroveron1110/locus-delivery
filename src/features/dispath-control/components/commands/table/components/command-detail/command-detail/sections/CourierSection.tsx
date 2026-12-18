"use client";

import { Bike, Check, ChevronRight, Phone, Search, X } from "lucide-react";
import type { DeliveryCommandListItem } from "@/features/dispath-control/types";
import type { CourierOption } from "../types";
import { inputCls } from "../constants";

interface Props {
  item: DeliveryCommandListItem;
  couriers: CourierOption[];
  editingCourier: boolean;
  selectedCourierId: string;
  courierSearch: string;
  filteredCouriers: CourierOption[];
  currentCourierId: string | null;
  hasCourier: boolean;
  canPickCourier: boolean;
  canInteractWithCourier: boolean;
  isSubmitting?: boolean;
  courierSearchRef: React.RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onSelectedCourierChange: (value: string) => void;
  onCancelEdit: () => void;
  onConfirm: (event: React.FormEvent<HTMLFormElement>) => void;
  onOpenEditor: () => void;
}

export function CourierSection(props: Props) {
  const {
    item,
    editingCourier,
    selectedCourierId,
    courierSearch,
    filteredCouriers,
    currentCourierId,
    hasCourier,
    canPickCourier,
    canInteractWithCourier,
    isSubmitting = false,
    courierSearchRef,
    onSearchChange,
    onSelectedCourierChange,
    onCancelEdit,
    onConfirm,
    onOpenEditor,
  } = props;

  const delivery = item.delivery;
  const activeCourierId = delivery?.courierId ?? currentCourierId;
  const isAssigned = Boolean(activeCourierId) || hasCourier;

  const hasValidSelection =
    Boolean(selectedCourierId) &&
    filteredCouriers.some((c) => c.id === selectedCourierId);
  const isSameCourier =
    Boolean(activeCourierId) && selectedCourierId === activeCourierId;
  const canSubmit = hasValidSelection && !isSameCourier && !isSubmitting;

  if (editingCourier && canPickCourier) {
    return (
      <form
        onSubmit={onConfirm}
        className="space-y-2.5 rounded-xl border border-indigo-500/40 bg-[#0f1624] p-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-200">
            <Bike size={14} className="text-indigo-400" />
            {isAssigned ? "Reasignar cadete" : "Asignar cadete"}
          </div>

          <button
            type="button"
            onClick={onCancelEdit}
            disabled={isSubmitting}
            aria-label="Cerrar selector de cadete"
            className="rounded-md p-1 text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-200 disabled:opacity-50"
          >
            <X size={14} />
          </button>
        </div>

        <div className="relative">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            ref={courierSearchRef}
            type="text"
            value={courierSearch}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Buscar por número, nombre o teléfono..."
            className={`${inputCls} h-9 w-full pl-8 pr-8 text-xs`}
          />
          {courierSearch && (
            <button
              type="button"
              onClick={() => {
                onSearchChange("");
                courierSearchRef.current?.focus();
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-300"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="max-h-48 overflow-y-auto rounded-lg border border-white/[0.08] bg-[#0a0f18] p-1">
          {filteredCouriers.length === 0 ? (
            <div className="px-3 py-5 text-center">
              <p className="text-xs text-zinc-400">Sin coincidencias</p>
              {courierSearch && (
                <button
                  type="button"
                  onClick={() => {
                    onSearchChange("");
                    courierSearchRef.current?.focus();
                  }}
                  className="mt-1 text-[11px] font-medium text-indigo-400 hover:text-indigo-300"
                >
                  Limpiar búsqueda
                </button>
              )}
            </div>
          ) : (
            <ul className="space-y-0.5" role="listbox" aria-label="Cadetes">
              {filteredCouriers.map((courier) => {
                const isCurrent = courier.id === activeCourierId;
                const isSelected = courier.id === selectedCourierId;

                return (
                  <li key={courier.id}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      disabled={isCurrent}
                      onClick={() => onSelectedCourierChange(courier.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left transition ${
                        isCurrent
                          ? "cursor-not-allowed opacity-50"
                          : isSelected
                            ? "bg-indigo-500/20 text-white ring-1 ring-indigo-400/50"
                            : "text-zinc-200 hover:bg-white/[0.05]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="inline-flex h-6 min-w-[2.25rem] shrink-0 items-center justify-center rounded bg-white/[0.06] px-1.5 text-[11px] font-bold tabular-nums text-indigo-300">
                          {courier.number != null ? `#${courier.number}` : "—"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">
                            {courier.name}
                          </p>
                          {courier.phone && (
                            <p className="truncate text-[10px] text-zinc-400">
                              {courier.phone}
                            </p>
                          )}
                        </div>
                      </div>

                      {isCurrent ? (
                        <span className="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300">
                          Actual
                        </span>
                      ) : isSelected ? (
                        <Check size={14} className="shrink-0 text-indigo-300" />
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={isSubmitting}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs text-zinc-300 transition hover:bg-white/[0.05] disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-indigo-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Guardando..."
              : isAssigned
                ? "Confirmar reasignación"
                : "Confirmar asignación"}
          </button>
        </div>
      </form>
    );
  }

  const cardContent = (
    <div className="flex w-full items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-300 transition group-hover:bg-indigo-500/25">
          <Bike size={15} />
        </div>

        <div className="min-w-0 text-left">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
            Cadete
          </p>

          {delivery?.courierId ? (
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <p className="truncate text-xs font-bold text-white">
                {delivery.courierNumber != null
                  ? `#${delivery.courierNumber}`
                  : "Asignado"}
                {delivery.courierName ? ` · ${delivery.courierName}` : ""}
              </p>

              {delivery.courierPhone && (
                <span className="inline-flex items-center gap-1 text-[11px] text-cyan-300">
                  <Phone size={11} />
                  {delivery.courierPhone}
                </span>
              )}
            </div>
          ) : (
            <p className="mt-0.5 text-xs font-medium text-amber-300/90">
              Sin cadete asignado
            </p>
          )}
        </div>
      </div>

      {canInteractWithCourier && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-200 transition group-hover:border-indigo-400/50 group-hover:bg-indigo-500/20">
          {isAssigned ? "Reasignar" : "Asignar"}
          <ChevronRight size={13} />
        </span>
      )}
    </div>
  );

  if (canInteractWithCourier) {
    return (
      <button
        type="button"
        onClick={onOpenEditor}
        className="group w-full rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 transition hover:border-indigo-500/40 hover:bg-indigo-500/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
      >
        {cardContent}
      </button>
    );
  }

  return (
    <div className="w-full rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
      {cardContent}
    </div>
  );
}
