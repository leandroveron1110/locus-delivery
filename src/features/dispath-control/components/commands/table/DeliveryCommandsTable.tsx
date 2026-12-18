"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Clock3,
  Copy,
  Eye,
  MapPin,
  MessageSquareText,
  Package,
  Search,
  X,
} from "lucide-react";

import { DeliveryCommandListItem } from "../../../types";
import { DeliveryCommandDetailModal } from "./components/command-detail/command-detail/DeliveryCommandDetailModal";
import { useCouriers } from "@/lib/useCouriers";

export interface CourierOption {
  id: string;
  number?: number | null;
  name: string;
  phone?: string | null;
}

type Filter = "PENDING" | "ALL";

interface Props {
  items: DeliveryCommandListItem[];
  deliveryCompanyId: string | null;
  onCancel: (stopId: string, reason?: string) => void | Promise<void>;
  loading?: boolean;
  busy?: boolean;
  onAccept?: (commandId: string) => void | Promise<void>;
  onAssignCourier: (courierId: string, stopId: string) => void | Promise<void>;
  onReject?: (commandId: string) => void | Promise<void>;
  onReassign: (
    courierId: string,
    stopId: string,
  ) => void | Promise<void>;
  onSaveLogistics?: (payload: any) => void | Promise<void>;
}

const statusLabels: Record<string, string> = {
  PENDING: "Pendiente",
  QUOTED: "Cotizado",
  ACCEPTED: "Aceptado",
  ASSIGNED: "Asignado",
  IN_TRANSIT: "En curso",
  COMPLETED: "Completado",
  DELIVERED: "Entregado",
  FAILED: "Fallido",
  REJECTED: "Rechazado",
  CANCELLED: "Cancelado",
};

const statusStyles: Record<string, string> = {
  PENDING: "border-amber-500/25 bg-amber-500/10 text-amber-300",
  QUOTED: "border-cyan-500/25 bg-cyan-500/10 text-cyan-300",
  ACCEPTED: "border-blue-500/25 bg-blue-500/10 text-blue-300",
  ASSIGNED: "border-indigo-500/25 bg-indigo-500/10 text-indigo-300",
  IN_TRANSIT: "border-sky-500/25 bg-sky-500/10 text-sky-300",
  COMPLETED: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  DELIVERED: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
  FAILED: "border-rose-500/25 bg-rose-500/10 text-rose-300",
  REJECTED: "border-rose-500/25 bg-rose-500/10 text-rose-300",
  CANCELLED: "border-zinc-500/25 bg-zinc-500/10 text-zinc-400",
};

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Fecha desconocida";

  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

function getRowKey(item: DeliveryCommandListItem) {
  return `${item.commandId}:${item.stopId ?? "command"}`;
}

export function DeliveryCommandsTable({
  items,
  loading = false,
  busy = false,
  deliveryCompanyId,
  onAccept,
  onAssignCourier,
  onReject,
  onCancel,
  onReassign,
  onSaveLogistics,
}: Props) {
  const [filter, setFilter] = useState<Filter>("PENDING");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedRowKey, setSelectedRowKey] = useState<string | null>(null);

  const { couriers: localCouriers } = useCouriers(deliveryCompanyId ?? "");

  const courierOptions = useMemo<CourierOption[]>(() => {
    return localCouriers.map((courier) => ({
      id: courier.id,
      number: courier.courierNumber,
      name: courier.fullName,
      phone: courier.phone,
    }));
  }, [localCouriers]);

  // Ordenamos las filas individualmente.
  // No agrupamos Commands ni Stops.
  const sortedItems = useMemo(() => {
    return [...items].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }, [items]);

  // Mantiene el item seleccionado sincronizado si `items` cambia en vivo.
  const selectedItem = useMemo(() => {
    if (!selectedRowKey) return null;
    return (
      sortedItems.find((item) => getRowKey(item) === selectedRowKey) ?? null
    );
  }, [sortedItems, selectedRowKey]);

  // Cantidad de comandos pendientes (sin duplicar comandos
  // que tengan varios destinos).
  const pendingCount = useMemo(() => {
    return new Set(
      sortedItems
        .filter((item) => item.logisticsStatus === "PENDING")
        .map((item) => item.commandId),
    ).size;
  }, [sortedItems]);

  // Filtrado por estado y búsqueda.
  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return sortedItems.filter((item) => {
      if (filter === "PENDING" && item.logisticsStatus !== "PENDING") {
        return false;
      }

      if (!normalizedSearch) return true;

      const searchableFields = [
        item.commandId,
        item.stopId ?? "",
        item.origin.name,
        item.origin.address,
        item.origin.nodeName ?? "",
        item.origin.nodeCode ?? "",
        item.destination?.address ?? "",
        item.delivery?.courierName ?? "",
        item.delivery?.courierPhone ?? "",
        item.commandNotes ?? "",
        item.stopNotes ?? "",
      ];

      return searchableFields.some((value) =>
        value.toLowerCase().includes(normalizedSearch),
      );
    });
  }, [sortedItems, filter, search]);

  // Las acciones de aceptar/rechazar pertenecen al Command,
  // no al Stop. Por eso mostramos los botones una sola vez
  // por comando, aunque existan varias filas.
  const commandActionRows = useMemo(() => {
    const seen = new Set<string>();
    const firstRows = new Set<string>();

    for (const item of filteredItems) {
      if (seen.has(item.commandId)) continue;

      seen.add(item.commandId);
      firstRows.add(getRowKey(item));
    }

    return firstRows;
  }, [filteredItems]);

  const handleCopyId = async (event: React.MouseEvent, commandId: string) => {
    event.stopPropagation();

    try {
      await navigator.clipboard.writeText(commandId);
      setCopiedId(commandId);

      window.setTimeout(() => {
        setCopiedId((current) => (current === commandId ? null : current));
      }, 1500);
    } catch {
      // El navegador puede bloquear el portapapeles.
    }
  };

  const hasActiveFilters = filter !== "PENDING" || search.trim().length > 0;

  return (
    <>
      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0d131d]">
        {/* HEADER */}
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-zinc-100">
                Pedidos recibidos
              </h2>

              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                  pendingCount > 0
                    ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                    : "border-white/10 bg-white/[0.03] text-zinc-400"
                }`}
              >
                {pendingCount} por decidir
              </span>
            </div>

            <p className="mt-1 text-[11px] text-zinc-500">
              Cada fila representa un destino individual. Hacé click para
              gestionar.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Código, comercio, destino o cadete..."
              aria-label="Buscar pedidos"
              className="h-9 w-full rounded-lg border border-white/10 bg-[#080d15] pl-9 pr-8 text-xs text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-cyan-500/40"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-300"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        {/* FILTERS */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
          <div className="flex items-center gap-1.5" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={filter === "PENDING"}
              onClick={() => setFilter("PENDING")}
              className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition ${
                filter === "PENDING"
                  ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                  : "text-zinc-400 hover:bg-white/[0.04]"
              }`}
            >
              Por decidir ({pendingCount})
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={filter === "ALL"}
              onClick={() => setFilter("ALL")}
              className={`rounded-md px-3 py-1.5 text-[11px] font-medium transition ${
                filter === "ALL"
                  ? "bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-500/30"
                  : "text-zinc-400 hover:bg-white/[0.04]"
              }`}
            >
              Todos ({sortedItems.length})
            </button>
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setFilter("ALL");
                setSearch("");
              }}
              className="text-[11px] text-cyan-400 hover:text-cyan-300"
            >
              Restablecer filtros
            </button>
          )}
        </div>

        {/* TABLE */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.06] bg-white/[0.015] text-[10px] uppercase tracking-wider text-zinc-500">
                <th className="px-3 py-3 font-medium">Pedido</th>
                <th className="px-3 py-3 font-medium">Origen</th>
                <th className="px-3 py-3 font-medium">Destino</th>
                <th className="px-3 py-3 font-medium">Cadete</th>
                <th className="px-3 py-3 font-medium">Estado</th>
                <th className="px-3 py-3 font-medium">Distancia / Precio</th>
                <th className="px-3 py-3 font-medium">Recibido</th>
                <th className="px-3 py-3 text-right font-medium">Acciones</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-white/[0.05]">
              {/* LOADING */}
              {loading &&
                [0, 1, 2].map((row) => (
                  <tr key={row}>
                    <td colSpan={8} className="p-3">
                      <div className="h-12 animate-pulse rounded-lg bg-white/[0.03]" />
                    </td>
                  </tr>
                ))}

              {/* EMPTY */}
              {!loading && filteredItems.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center">
                    <Package size={22} className="mx-auto mb-2 text-zinc-600" />

                    <p className="text-xs font-medium text-zinc-300">
                      No hay pedidos para mostrar
                    </p>

                    <p className="mt-1 text-[11px] text-zinc-500">
                      Probá cambiando los filtros o el término de búsqueda.
                    </p>
                  </td>
                </tr>
              )}

              {/* INDIVIDUAL ROWS */}
              {!loading &&
                filteredItems.map((item) => {
                  const rowKey = getRowKey(item);

                  const status = item.stopId
                    ? (item.delivery?.status ??
                      item.destination?.status ??
                      "PENDING")
                    : item.logisticsStatus;

                  const canDecide =
                    item.logisticsStatus === "PENDING" &&
                    commandActionRows.has(rowKey);

                  const courier = item.delivery;

                  return (
                    <tr
                      key={rowKey}
                      onClick={() => setSelectedRowKey(rowKey)}
                      className="cursor-pointer transition hover:bg-white/[0.025]"
                    >
                      {/* COMMAND */}
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold text-zinc-100">
                            {item.commandId.slice(0, 8)}
                          </span>

                          <button
                            type="button"
                            onClick={(event) =>
                              handleCopyId(event, item.commandId)
                            }
                            title="Copiar código"
                            aria-label="Copiar código completo"
                            className="rounded p-1 text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200"
                          >
                            {copiedId === item.commandId ? (
                              <Check size={12} className="text-emerald-400" />
                            ) : (
                              <Copy size={12} />
                            )}
                          </button>
                        </div>

                        <div className="mt-1 flex items-center gap-1 text-[10px] text-zinc-500">
                          {item.source === "BUSINESS_PANEL"
                            ? "Negocio"
                            : "Logística"}

                          {item.commandNotes && (
                            <span
                              title={item.commandNotes}
                              className="ml-1 text-zinc-400"
                            >
                              <MessageSquareText size={11} />
                            </span>
                          )}
                        </div>

                        {item.stopNotes && (
                          <div
                            title={item.stopNotes}
                            className="mt-1 text-[10px] text-zinc-500"
                          >
                            Nota de entrega
                          </div>
                        )}
                      </td>

                      {/* ORIGIN */}
                      <td className="px-3 py-3">
                        <div className="flex items-start gap-2">
                          <MapPin
                            size={13}
                            className="mt-0.5 shrink-0 text-emerald-400"
                          />

                          <div className="min-w-0">
                            <p className="max-w-[190px] truncate text-xs font-medium text-zinc-200">
                              {item.origin.name}
                            </p>

                            <p className="mt-0.5 max-w-[190px] truncate text-[10px] text-zinc-500">
                              {item.origin.address}
                            </p>

                            {item.origin.nodeName && (
                              <p className="mt-1 text-[10px] text-cyan-500/80">
                                {item.origin.nodeName}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* DESTINATION */}
                      <td className="px-3 py-3">
                        <div className="flex items-start gap-2">
                          <MapPin
                            size={13}
                            className="mt-0.5 shrink-0 text-rose-400"
                          />

                          <div className="min-w-0">
                            {item.destination?.address ? (
                              <p className="max-w-[210px] truncate text-xs text-zinc-200">
                                {item.destination.address}
                              </p>
                            ) : (
                              <p className="text-xs italic text-amber-400/80">
                                Destino sin definir
                              </p>
                            )}

                            {item.stopFailureReason && (
                              <p
                                title={item.stopFailureReason}
                                className="mt-1 max-w-[210px] truncate text-[10px] text-rose-400"
                              >
                                {item.stopFailureReason}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* COURIER */}
                      <td className="px-3 py-3">
                        {courier ? (
                          <div>
                            <p className="text-xs font-medium text-zinc-200">
                              {courier.courierNumber}
                            </p>

                            <p className="mt-0.5 text-[10px] text-zinc-500">
                              {courier.courierPhone}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-zinc-600">
                            Sin cadete
                          </span>
                        )}
                      </td>

                      {/* STATUS */}
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-md border px-2 py-1 text-[10px] font-medium ${
                            statusStyles[status] ??
                            "border-white/10 bg-white/5 text-zinc-400"
                          }`}
                        >
                          {statusLabels[status] ?? status}
                        </span>
                      </td>

                      {/* DISTANCE / PRICE */}
                      <td className="px-3 py-3 tabular-nums">
                        <p className="text-xs text-zinc-300">
                          {item.distanceKm !== null
                            ? `${item.distanceKm} km`
                            : "—"}
                        </p>

                        <p className="mt-1 text-[11px] font-medium text-zinc-400">
                          {item.quotedCost !== null
                            ? formatCurrency(item.quotedCost)
                            : "Sin cotizar"}
                        </p>
                      </td>

                      {/* DATE */}
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-zinc-400">
                          <Clock3 size={12} className="text-zinc-600" />
                          {formatDate(item.createdAt)}
                        </div>
                      </td>

                      {/* ACTIONS */}
                      <td
                        className="px-3 py-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedRowKey(rowKey)}
                            title="Ver detalle y gestionar"
                            aria-label="Ver detalle del pedido"
                            className="rounded-md border border-white/10 bg-white/[0.03] p-1.5 text-zinc-300 transition hover:bg-white/[0.08]"
                          >
                            <Eye size={13} />
                          </button>

                          {canDecide && (
                            <>
                              {onReject && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => onReject(item.commandId)}
                                  className="rounded-md border border-rose-500/25 bg-rose-500/10 px-2 py-1.5 text-[10px] font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                                >
                                  Rechazar
                                </button>
                              )}

                              {onAccept && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => onAccept(item.commandId)}
                                  className="rounded-md bg-emerald-500 px-2.5 py-1.5 text-[10px] font-semibold text-[#07130d] transition hover:bg-emerald-400 disabled:opacity-50"
                                >
                                  Aceptar
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        {/* FOOTER */}
        <div className="flex items-center justify-between border-t border-white/[0.06] px-3 py-2 tabular-nums">
          <span className="text-[10px] text-zinc-500">
            {filteredItems.length}{" "}
            {filteredItems.length === 1
              ? "entrega mostrada"
              : "entregas mostradas"}
          </span>

          <span className="text-[10px] text-zinc-600">
            Ordenados por fecha de recepción
          </span>
        </div>
      </section>

      <DeliveryCommandDetailModal
        item={selectedItem}
        deliveryCompanyId={deliveryCompanyId}
        open={Boolean(selectedItem)}
        couriers={courierOptions}
        onClose={() => setSelectedRowKey(null)}
        onAccept={async (commandId) => {
          await onAccept?.(commandId);
          setSelectedRowKey(null);
        }}
        onReject={async (commandId) => {
          await onReject?.(commandId);
          setSelectedRowKey(null);
        }}
        onCancel={async (commandId, reason) => {
          await onCancel(commandId, reason);
          setSelectedRowKey(null);
        }}
        onAssignCourier={onAssignCourier}
        onReassign={onReassign}
        onSaveLogistics={onSaveLogistics}
      />
    </>
  );
}
