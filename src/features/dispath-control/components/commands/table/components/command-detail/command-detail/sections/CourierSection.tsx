"use client";

import { Bike, Phone, Search } from "lucide-react";
import type { DeliveryCommandListItem } from "@/features/dispath-control/types";
import type { CourierOption } from "../types";
import { inputCls } from "../constants";
import { formatCourierLabel } from "../utils";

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
  courierSearchRef: React.RefObject<HTMLInputElement | null>;
  onSearchChange: (value: string) => void;
  onSelectedCourierChange: (value: string) => void;
  onCancelEdit: () => void;
  onConfirm: (event: React.FormEvent<HTMLFormElement>) => void;
  onOpenEditor: () => void;
}

export function CourierSection(props: Props) {
  const {
    item, editingCourier, selectedCourierId, courierSearch, filteredCouriers,
    currentCourierId, hasCourier, canPickCourier, canInteractWithCourier,
    courierSearchRef, onSearchChange, onSelectedCourierChange, onCancelEdit,
    onConfirm, onOpenEditor,
  } = props;

  if (editingCourier && canPickCourier) {
    return (
      <form onSubmit={onConfirm} className="space-y-2.5 rounded-xl border border-indigo-500/35 bg-indigo-950/25 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-200">
            <Bike size={14} className="text-indigo-400" />
            {hasCourier ? "Reasignar a otro cadete" : "Asignar cadete"}
          </div>
          <div className="relative w-44">
            <Search size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              ref={courierSearchRef}
              type="text"
              value={courierSearch}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar # o nombre..."
              className={`${inputCls} h-7 pl-7 text-[11px]`}
            />
          </div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={selectedCourierId}
            onChange={(e) => onSelectedCourierChange(e.target.value)}
            className={`${inputCls} h-9 flex-1`}
          >
            {filteredCouriers.length === 0 ? (
              <option value="">Sin coincidencias</option>
            ) : filteredCouriers.map((courier) => (
              <option key={courier.id} value={courier.id}>
                {formatCourierLabel(courier)}
                {courier.id === currentCourierId ? " (actual)" : ""}
              </option>
            ))}
          </select>
          <div className="flex shrink-0 gap-1.5">
            <button type="button" onClick={onCancelEdit} className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 hover:bg-white/[0.05]">
              Cancelar
            </button>
            <button type="submit" className="rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-400">
              {hasCourier ? "Reasignar" : "Asignar"}
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div
      role={canInteractWithCourier ? "button" : undefined}
      tabIndex={canInteractWithCourier ? 0 : undefined}
      onClick={onOpenEditor}
      onKeyDown={(e) => {
        if (canInteractWithCourier && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpenEditor();
        }
      }}
      className={`rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 transition ${
        canInteractWithCourier ? "cursor-pointer hover:border-indigo-500/35 hover:bg-indigo-500/[0.05]" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
          <Bike size={13} className="text-indigo-400" />Cadete
        </div>
        {canInteractWithCourier && (
          <span className="text-[11px] font-medium text-indigo-300/90">
            {hasCourier ? "Clic para reasignar" : "Clic para asignar"}
          </span>
        )}
      </div>
      {item.delivery?.courierId ? (
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-white">
            {item.delivery.courierNumber != null ? `#${item.delivery.courierNumber}` : "Asignado"}{" "}
            {item.delivery.courierName ? `· ${item.delivery.courierName}` : ""}
          </p>
          {item.delivery.courierPhone && (
            <a
              href={`tel:${item.delivery.courierPhone}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-xs text-cyan-300 hover:underline"
            >
              <Phone size={12} />{item.delivery.courierPhone}
            </a>
          )}
        </div>
      ) : (
        <p className="mt-1.5 text-xs text-amber-300/90">Sin cadete asignado</p>
      )}
    </div>
  );
}
