"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Calculator,
  Clock3,
  Map,
  PackagePlus,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import { DispatchHeader } from "./components/DispatchHeader";
import { DispatchSummary } from "./components/DispatchSummary";
import { DeliveryCommandsTable } from "./components/commands/table/DeliveryCommandsTable";

import {
  CreateLogisticsOrigin,
  CreateLogisticsOriginPayload,
} from "./components/create-logistics-origin/CreateLogisticsOrigin";

import { QuickOrderPanel } from "./components/quick/QuickOrderPanel";

import { ListActiveCommandsResponse } from "./types";

import { fetchCommandsActives } from "@/mini-back/infrastructure/network/delivery-command/delivery-command.api";

import { logisticsOriginOrchestrator } from "@/mini-back/orchestrators/logistics-origin/logistics-origin.orchestrator";

import { CreateLogisticsOriginInput } from "@/mini-back/core/logistics-origin-core/public";
import ControlNodesMap from "./components/control-nodes/ControlNodesMap";
import { syncLogisticsOrigins } from "@/mini-back/infrastructure/syncs/logistics-origin.sync";
import {
  assingatedStopsApi,
  fetchtCancelDeliveryDispatchFinished,
  reassingatedStopsApi,
} from "@/mini-back/infrastructure/network/delivery-stop/delivery-stop-api";
import { syncCouriers } from "@/mini-back/infrastructure/syncs/sync-couriers";
import { QuickQuoteCard } from "./components/quick-quote-card/QuickQuoteCard";

interface DispatchControlProps {
  deliveryCompanyId: string;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  const tag = target.tagName.toLowerCase();

  return (
    tag === "input" ||
    tag === "textarea" ||
    tag === "select" ||
    target.isContentEditable
  );
}

export default function DispatchControl({
  deliveryCompanyId,
}: DispatchControlProps) {
  const [data, setData] = useState<ListActiveCommandsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [originError, setOriginError] = useState<string | null>(null);
  const [creatingOrigin, setCreatingOrigin] = useState(false);

  const [showCreateOrigin, setShowCreateOrigin] = useState(false);
  const [showQuickOrder, setShowQuickOrder] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showQuoteCard, setShowQuoteCard] = useState(false);

  const refresh = useCallback(async () => {
    if (!deliveryCompanyId) {
      setError("No se identificó la mensajería.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await syncLogisticsOrigins();
      await syncCouriers(deliveryCompanyId);
      const response = await fetchCommandsActives(deliveryCompanyId);

      if (!response) {
        throw new Error("No se pudieron obtener las solicitudes.");
      }

      setData(response);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al cargar las solicitudes.",
      );
    } finally {
      setLoading(false);
    }
  }, [deliveryCompanyId]);

  useEffect(() => {
    setData(null);
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (showQuickOrder) {
          setShowQuickOrder(false);
          return;
        }

        if (showCreateOrigin && !creatingOrigin) {
          setShowCreateOrigin(false);
          return;
        }

        if (showQuoteCard) {
          setShowQuoteCard(false);
          return;
        }

        if (showMap) {
          setShowMap(false);
        }

        return;
      }

      const isQuickOrderShortcut =
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        event.key.toLowerCase() === "q";

      if (isQuickOrderShortcut && !isTypingTarget(event.target)) {
        event.preventDefault();

        setShowCreateOrigin(false);
        setShowQuickOrder((prev) => !prev);
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    showCreateOrigin,
    showQuickOrder,
    creatingOrigin,
    showMap,
    showQuoteCard,
  ]);

  const openCreateOriginModal = () => {
    setOriginError(null);
    setShowQuickOrder(false);
    setShowCreateOrigin(true);
  };

  const handleCancel = async (stop: string) => {
    await fetchtCancelDeliveryDispatchFinished(stop);
  };

  const handleAssing = async (courierId: string, stopId: string) => {
    await assingatedStopsApi({
      assignedById: courierId,
      assignedByType: "DISPATCHER",
      courierId,
      deliveryCompanyId: deliveryCompanyId,
      stopId: stopId,
    });
  };

  const handleReassign = async (courierId: string, stopId: string) => {
    await reassingatedStopsApi({
      assignedById: courierId,
      assignedByType: "DISPATCHER",
      courierId,
      deliveryCompanyId: deliveryCompanyId,
      stopId: stopId,
    });
  };

  const handleCreateOrigin = async (payload: CreateLogisticsOriginPayload) => {
    setOriginError(null);
    setCreatingOrigin(true);

    try {
      const input: CreateLogisticsOriginInput = {
        idTemp: crypto.randomUUID(),
        deliveryCompanyId: payload.deliveryCompanyId,
        businessId: payload.businessId,
        name: payload.name,
        phone: payload.phone,
        address: payload.address,
        latitude: payload.latitude,
        longitude: payload.longitude,
        nodeId: payload.nodeId,
        defaultNotes: payload.defaultNotes,
        source: "LOGISTICS_PANEL",
      };

      const result =
        await logisticsOriginOrchestrator.createLogisticsOrigin(input);

      if (!result.success) {
        const message =
          result.errors?.join(" · ") || "No se pudo crear el origen.";
        setOriginError(message);
        return;
      }

      setShowCreateOrigin(false);
      await refresh();
    } catch (err) {
      setOriginError(
        err instanceof Error
          ? err.message
          : "Ocurrió un error al registrar el negocio.",
      );
    } finally {
      setCreatingOrigin(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#090d14] text-zinc-100">
      <DispatchHeader baseId={deliveryCompanyId} />

      <div className="mx-auto max-w-[1600px] space-y-3 px-3 py-3 sm:px-5 lg:px-6">
        {/* HEADER DE CONTROL */}
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0d131d] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
              <Activity size={14} />
              <span>Centro de control</span>
            </div>

            <span className="hidden h-3.5 w-px bg-white/10 sm:inline" />

            <div className="hidden items-center gap-1.5 text-xs text-zinc-400 sm:flex">
              <Clock3 size={13} className="text-zinc-500" />

              {new Date().toLocaleDateString("es-AR", {
                weekday: "short",
                day: "2-digit",
                month: "short",
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuoteCard((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition ${
                showQuoteCard
                  ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                  : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]"
              }`}
            >
              {showQuoteCard ? <X size={13} /> : <Calculator size={13} />}
              {showQuoteCard ? "Ocultar cotizador" : "Cotizador"}
            </button>

            <button
              type="button"
              onClick={() => setShowMap((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition ${
                showMap
                  ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-300"
                  : "border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.07]"
              }`}
            >
              {showMap ? <X size={13} /> : <></>}
              {showMap ? "Ocultar mapa" : "Ver mapa"}
            </button>

            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-xs text-zinc-300 transition hover:bg-white/[0.07] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              Actualizar
            </button>

            <button
              type="button"
              onClick={() => {
                setShowCreateOrigin(false);
                setShowQuickOrder(true);
              }}
              title="Atajo: Alt + Q"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/15 px-3 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/25"
            >
              <PackagePlus size={14} />
              Pedido rápido
              <kbd className="hidden rounded border border-cyan-400/25 bg-[#07111b]/80 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200 sm:inline">
                Alt+Q
              </kbd>
            </button>

            <button
              type="button"
              onClick={openCreateOriginModal}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cyan-500 px-3 text-xs font-semibold text-[#07111b] transition hover:bg-cyan-400"
            >
              <Plus size={14} />
              Agregar negocio
            </button>
          </div>
        </section>

        {/* ERROR GLOBAL */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-2.5 text-xs text-rose-300"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="shrink-0 rounded-md border border-rose-400/25 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-200 transition hover:bg-rose-500/20"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* RESUMEN */}
        <DispatchSummary data={data} loading={loading} />

        {/* COTIZADOR RÁPIDO OPCIONAL */}
        {/* MODAL: COTIZADOR RÁPIDO */}
        {showQuoteCard && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-quote-title"
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-0 backdrop-blur-md sm:p-4 lg:p-6"
            onClick={() => setShowQuoteCard(false)}
          >
            <div
              className="flex h-[100dvh] w-full flex-col overflow-hidden border-white/10 bg-[#0b111a] shadow-2xl sm:h-auto sm:max-h-[92dvh] sm:max-w-4xl sm:rounded-2xl sm:border"
              onClick={(event) => event.stopPropagation()}
            >
              <header className="flex shrink-0 items-center justify-between border-b border-white/[0.08] px-5 py-4">
                <div>
                  <h2
                    id="quick-quote-title"
                    className="text-base font-semibold text-white"
                  >
                    Cotizador de envíos
                  </h2>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    Calculá tarifas y solicitá un cadete.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowQuoteCard(false)}
                  className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                  aria-label="Cerrar cotizador"
                >
                  <X size={19} />
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-6">
                <QuickQuoteCard deliveryCompanyId={deliveryCompanyId} />
              </div>
            </div>
          </div>
        )}

        {/* MAPA OPERATIVO OPCIONAL */}
        {showMap && (
          <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0d131d]">
            <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-2.5">
              <div>
                <h2 className="text-xs font-semibold text-zinc-200">
                  Mapa operativo
                </h2>
                <p className="text-[11px] text-zinc-500">
                  Distribución geográfica de nodos y actividad.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowMap(false)}
                className="rounded-md p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-white"
                aria-label="Ocultar mapa"
              >
                <X size={15} />
              </button>
            </div>

            <div className="p-2">
              <ControlNodesMap
                initialPosition={[-32.4846, -58.2329]}
                selectedNodeId=""
                deliveryCompanyId={deliveryCompanyId}
                onNodeClick={() => {}}
              />
            </div>
          </section>
        )}

        {/* TABLA PRINCIPAL */}
        <DeliveryCommandsTable
          items={data?.items ?? []}
          deliveryCompanyId={deliveryCompanyId}
          loading={loading}
          onCancel={handleCancel}
          onAssignCourier={handleAssing}
          onReassign={handleReassign}
        />

        <footer className="border-t border-white/[0.06] pt-2.5 text-[11px] text-zinc-600">
          Hunay Delivery · Central de operaciones
        </footer>
      </div>

      {/* MODAL: PEDIDO RÁPIDO */}
      {showQuickOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-order-title"
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setShowQuickOrder(false)}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e141f] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <h2
                  id="quick-order-title"
                  className="text-sm font-semibold text-white"
                >
                  Crear pedido rápido
                </h2>

                <span className="rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
                  Alt + Q
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowQuickOrder(false)}
                className="rounded-lg p-1 text-zinc-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Cerrar pedido rápido"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto p-3">
              <QuickOrderPanel deliveryCompanyId={deliveryCompanyId} />
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREAR NEGOCIO */}
      {showCreateOrigin && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-origin-title"
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => {
            if (!creatingOrigin) setShowCreateOrigin(false);
          }}
        >
          <div
            className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0e141f] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <div className="flex items-baseline gap-2.5">
                <h2
                  id="create-origin-title"
                  className="text-base font-semibold text-white"
                >
                  Incorporar negocio
                </h2>

                <span className="hidden text-xs text-zinc-400 sm:inline">
                  · Nuevo punto de retiro en Concepción del Uruguay
                </span>
              </div>

              <button
                type="button"
                disabled={creatingOrigin}
                onClick={() => setShowCreateOrigin(false)}
                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:opacity-40"
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 overflow-y-auto px-5 py-4">
              {originError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
                >
                  {originError}
                </div>
              )}

              <CreateLogisticsOrigin
                deliveryCompanyId={deliveryCompanyId}
                onSubmit={handleCreateOrigin}
                onCancel={() => setShowCreateOrigin(false)}
              />
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
