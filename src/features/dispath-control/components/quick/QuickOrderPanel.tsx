"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Loader2,
  MapPin,
  Navigation,
  PackagePlus,
  Phone,
  Plus,
  Search,
  X,
} from "lucide-react";

import type { LocalLogisticsOrigin } from "@/mini-back/infrastructure/dexie/schemas/local-logistics-origin";
import { db } from "@/mini-back/infrastructure/dexie/db";
import {
  apiCreateCommand,
  CreateDeliveryCommandInputV2,
} from "@/mini-back/infrastructure/network/delivery-command/delivery-command.api";

type CommandSource =
  | "BUSINESS_APP"
  | "LOGISTICS_PANEL"
  | "CONSUMER_APP"
  | "API";

type QuickOrderMode = "COUNT_ONLY" | "ADDRESS_AND_COUNT";

interface QuickOrderPayload {
  source: CommandSource;
  businessId: string | null;
  deliveryCompanyId: string;
  logisticsOriginId?: string;
  originName: string;
  originAddress: string;
  originLatitude: number;
  originLongitude: number;
  nodeId: string | null;
  destinationMode: QuickOrderMode;
  destinationAddress: string | null;
  notes: string | null;
  stops: {
    destinationAddress: string | null;
    destinationLatitude: null;
    destinationLongitude: null;
  }[];
}

interface QuickOrderPanelProps {
  deliveryCompanyId: string;
  onCreate?: (payload: QuickOrderPayload) => Promise<void> | void;
}

const INITIAL_STOP_COUNT = 1;
const MAX_STOPS = 20;
const SEARCH_LIMIT = 10;
const DEBOUNCE_MS = 300;

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function QuickOrderPanel({
  deliveryCompanyId,
  onCreate,
}: QuickOrderPanelProps) {
  const [selectedOrigin, setSelectedOrigin] =
    useState<LocalLogisticsOrigin | null>(null);

  const [originSearch, setOriginSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showOriginSuggestions, setShowOriginSuggestions] = useState(false);

  const [orderMode, setOrderMode] = useState<QuickOrderMode>("COUNT_ONLY");
  const [destinationAddress, setDestinationAddress] = useState("");
  const [stopCount, setStopCount] = useState(INITIAL_STOP_COUNT);
  const [notes, setNotes] = useState("");

  const [creatingOrder, setCreatingOrder] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Debounce de búsqueda.
  useEffect(() => {
    const trimmed = originSearch.trim();

    if (!trimmed || selectedOrigin) {
      setDebouncedSearch("");
      return;
    }

    const timer = window.setTimeout(() => {
      setDebouncedSearch(trimmed);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [originSearch, selectedOrigin]);

  // Cerrar sugerencias al hacer clic fuera.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowOriginSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Búsqueda local en Dexie.
  const searchResult = useLiveQuery(
    async () => {
      if (!deliveryCompanyId) {
        return {
          items: [] as LocalLogisticsOrigin[],
          hasMore: false,
        };
      }

      const normalizedQuery = normalizeText(debouncedSearch);
      const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
      const digitsQuery = debouncedSearch.replace(/\D/g, "");

      const collection = db.logisticsOrigin
        .where("deliveryCompanyId")
        .equals(deliveryCompanyId);

      if (tokens.length === 0) {
        const rows = await collection
          .filter((origin) => origin.isActive)
          .limit(SEARCH_LIMIT + 1)
          .toArray();

        return {
          items: rows.slice(0, SEARCH_LIMIT),
          hasMore: rows.length > SEARCH_LIMIT,
        };
      }

      const matched = await collection
        .filter((origin) => {
          if (!origin.isActive) return false;

          const name = normalizeText(origin.name);
          const address = normalizeText(origin.address);
          const phone = origin.phone ? normalizeText(origin.phone) : "";

          const phoneDigits = origin.phone
            ? origin.phone.replace(/\D/g, "")
            : "";

          const searchable = `${name} ${address} ${phone}`;

          const matchesTokens = tokens.every((token) =>
            searchable.includes(token),
          );

          const matchesPhone =
            digitsQuery.length >= 3 && phoneDigits.includes(digitsQuery);

          return matchesTokens || matchesPhone;
        })
        .toArray();

      matched.sort((a, b) => {
        const aName = normalizeText(a.name);
        const bName = normalizeText(b.name);

        const aStarts = aName.startsWith(normalizedQuery) ? 0 : 1;
        const bStarts = bName.startsWith(normalizedQuery) ? 0 : 1;

        if (aStarts !== bStarts) return aStarts - bStarts;

        const aIncludes = aName.includes(normalizedQuery) ? 0 : 1;
        const bIncludes = bName.includes(normalizedQuery) ? 0 : 1;

        if (aIncludes !== bIncludes) return aIncludes - bIncludes;

        return aName.localeCompare(bName);
      });

      return {
        items: matched.slice(0, SEARCH_LIMIT),
        hasMore: matched.length > SEARCH_LIMIT,
      };
    },
    [deliveryCompanyId, debouncedSearch],
    undefined,
  );

  // Mantener actualizado el origen seleccionado.
  const selectedIdTemp = selectedOrigin?.idTemp;

  const liveSelectedOrigin = useLiveQuery(
    async () => {
      if (!selectedIdTemp) return undefined;

      return db.logisticsOrigin.get(selectedIdTemp);
    },
    [selectedIdTemp],
    undefined,
  );

  useEffect(() => {
    if (!selectedIdTemp || !liveSelectedOrigin) return;

    if (
      !liveSelectedOrigin.isActive ||
      liveSelectedOrigin.deliveryCompanyId !== deliveryCompanyId
    ) {
      setSelectedOrigin(null);
      setOriginSearch("");
      setDebouncedSearch("");
      setShowOriginSuggestions(false);
      return;
    }

    setSelectedOrigin((current) => {
      if (!current) return liveSelectedOrigin;

      const changed =
        current.name !== liveSelectedOrigin.name ||
        current.address !== liveSelectedOrigin.address ||
        current.phone !== liveSelectedOrigin.phone ||
        current.latitude !== liveSelectedOrigin.latitude ||
        current.longitude !== liveSelectedOrigin.longitude ||
        current.nodeId !== liveSelectedOrigin.nodeId ||
        current.businessId !== liveSelectedOrigin.businessId ||
        current.defaultNotes !== liveSelectedOrigin.defaultNotes;

      return changed ? liveSelectedOrigin : current;
    });
  }, [selectedIdTemp, liveSelectedOrigin, deliveryCompanyId]);

  const filteredOrigins = searchResult?.items ?? [];
  const hasMoreOrigins = searchResult?.hasMore ?? false;

  const isDebouncing = originSearch.trim() !== debouncedSearch;

  const loadingOrigins =
    Boolean(deliveryCompanyId) && (searchResult === undefined || isDebouncing);

  // Seleccionar origen.
  const selectOrigin = useCallback((origin: LocalLogisticsOrigin) => {
    setSelectedOrigin(origin);
    setOriginSearch(origin.name);
    setDebouncedSearch("");
    setShowOriginSuggestions(false);
    setFeedback(null);

    if (origin.defaultNotes) {
      setNotes((previous) => previous || origin.defaultNotes || "");
    }
  }, []);

  // Quitar selección y volver a buscar.
  const clearOrigin = useCallback(() => {
    setSelectedOrigin(null);
    setOriginSearch("");
    setDebouncedSearch("");
    setShowOriginSuggestions(true);
    setFeedback(null);
  }, []);

  const updateStopCount = (value: number) => {
    if (!Number.isFinite(value)) return;

    setStopCount(Math.min(MAX_STOPS, Math.max(1, Math.floor(value))));
  };

  // Crear comando.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback(null);

    // if (!onCreate) {
    //   setFeedback({
    //     type: "error",
    //     message: "La creación del pedido todavía no está conectada.",
    //   });
    //   return;
    // }

    if (!selectedOrigin) {
      setFeedback({
        type: "error",
        message: "Seleccioná un punto de retiro.",
      });
      return;
    }

    const trimmedAddress = destinationAddress.trim();

    if (orderMode === "ADDRESS_AND_COUNT" && !trimmedAddress) {
      setFeedback({
        type: "error",
        message: "Ingresá la dirección de envío.",
      });
      return;
    }

    const latitude = Number(selectedOrigin.latitude);
    const longitude = Number(selectedOrigin.longitude);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      setFeedback({
        type: "error",
        message: "El origen no tiene coordenadas válidas.",
      });
      return;
    }

    if (stopCount < 1 || stopCount > MAX_STOPS) {
      setFeedback({
        type: "error",
        message: `La cantidad de stops debe estar entre 1 y ${MAX_STOPS}.`,
      });
      return;
    }

    const resolvedAddress =
      orderMode === "ADDRESS_AND_COUNT" ? trimmedAddress : null;

    const trimmedNotes = notes.trim();

    const payload: CreateDeliveryCommandInputV2 = {
      source: "LOGISTICS_PANEL",
      deliveryCompanyId,
      ...(selectedOrigin.businessId
        ? { businessId: selectedOrigin.businessId }
        : {}),
      ...(selectedOrigin.id ? { logisticsOriginId: selectedOrigin.id } : {}),
      originName: selectedOrigin.name,
      originAddress: selectedOrigin.address,
      originLatitude: latitude,
      originLongitude: longitude,
      ...(selectedOrigin.nodeId ? { nodeId: selectedOrigin.nodeId } : {}),
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      stops: Array.from({ length: stopCount }, (_, index) =>
        index === 0 && orderMode === "ADDRESS_AND_COUNT" && trimmedAddress
          ? { destinationAddress: trimmedAddress }
          : {},
      ),
    };

    try {
      setCreatingOrder(true);

      await apiCreateCommand(payload);

      setFeedback({
        type: "success",
        message: "Pedido creado correctamente.",
      });

      setSelectedOrigin(null);
      setOriginSearch("");
      setDebouncedSearch("");
      setShowOriginSuggestions(false);
      setOrderMode("COUNT_ONLY");
      setDestinationAddress("");
      setStopCount(INITIAL_STOP_COUNT);
      setNotes("");
    } catch (error) {
      console.error("Error creando pedido:", error);

      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "No se pudo crear el pedido.",
      });
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <aside className="rounded-xl border border-white/[0.08] bg-[#0d131d] p-3">
      {/* ENCABEZADO */}
      <div className="mb-3 flex items-center gap-2 border-b border-white/[0.06] pb-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
          <PackagePlus size={16} />
        </span>

        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-white">Pedido rápido</h2>
          <p className="text-[11px] text-zinc-500">Nuevo comando de entregas</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {/* PUNTO DE RETIRO */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="min-w-0 truncate text-xs font-semibold text-zinc-300">
              Punto de retiro
              {selectedOrigin && (
                <span className="ml-1.5 font-normal text-cyan-400">
                  · {selectedOrigin.name}
                </span>
              )}
            </label>

            <span className="shrink-0 text-[10px] text-zinc-500">
              Obligatorio
            </span>
          </div>

          <div ref={containerRef} className="relative">
            <div className="relative">
              {loadingOrigins && showOriginSuggestions ? (
                <Loader2
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 animate-spin text-cyan-400"
                />
              ) : (
                <MapPin
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
                />
              )}

              <input
                value={selectedOrigin ? selectedOrigin.address : originSearch}
                onChange={(event) => {
                  setOriginSearch(event.target.value);
                  setSelectedOrigin(null);
                  setShowOriginSuggestions(true);
                  setFeedback(null);
                }}
                onFocus={() => {
                  if (!selectedOrigin) {
                    setShowOriginSuggestions(true);
                  }
                }}
                readOnly={Boolean(selectedOrigin)}
                placeholder="Buscar comercio, dirección o teléfono..."
                autoComplete="off"
                className="w-full rounded-lg border border-white/10 bg-[#090d14] py-2.5 pl-9 pr-9 text-xs text-white outline-none transition placeholder:text-zinc-600 focus:border-cyan-400"
              />

              {(originSearch || selectedOrigin) && (
                <button
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    clearOrigin();
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 transition hover:text-white"
                  aria-label="Cambiar punto de retiro"
                >
                  <X size={14} />
                </button>
              )}
            </div>

            {/* RESULTADOS */}
            {showOriginSuggestions && !selectedOrigin && (
              <div className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-white/10 bg-[#151d2a] shadow-xl">
                {loadingOrigins ? (
                  <p className="px-3 py-3 text-center text-xs text-zinc-500">
                    Buscando...
                  </p>
                ) : filteredOrigins.length > 0 ? (
                  <>
                    {filteredOrigins.map((origin) => (
                      <button
                        key={origin.idTemp}
                        type="button"
                        onMouseDown={(event) => {
                          event.preventDefault();
                          selectOrigin(origin);
                        }}
                        className="flex w-full items-start gap-2.5 border-b border-white/[0.05] px-3 py-2.5 text-left transition last:border-0 hover:bg-white/[0.05]"
                      >
                        <MapPin
                          size={14}
                          className="mt-0.5 shrink-0 text-cyan-400"
                        />

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold text-white">
                            {origin.name}
                          </span>

                          <span className="mt-0.5 block whitespace-normal break-words text-[11px] leading-snug text-zinc-300">
                            {origin.address}
                          </span>

                          {origin.phone && (
                            <span className="mt-1 flex items-center gap-1 text-[10px] text-zinc-500">
                              <Phone size={10} />
                              {origin.phone}
                            </span>
                          )}
                        </span>
                      </button>
                    ))}

                    {hasMoreOrigins && (
                      <p className="px-3 py-2 text-center text-[10px] text-zinc-500">
                        Mostrando {SEARCH_LIMIT}. Escribí más para filtrar.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="px-3 py-3 text-center text-xs text-zinc-500">
                    No se encontraron puntos de origen.
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        {/* DESTINO Y CANTIDAD */}
        <section className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-zinc-300">
              Destino y entregas
            </label>

            <span className="text-[10px] text-zinc-500">Máx. {MAX_STOPS}</span>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/10 bg-[#090d14] p-1">
            <button
              type="button"
              onClick={() => {
                setOrderMode("COUNT_ONLY");
                setFeedback(null);
              }}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                orderMode === "COUNT_ONLY"
                  ? "bg-cyan-500/15 text-cyan-300"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Por cantidad
            </button>

            <button
              type="button"
              onClick={() => {
                setOrderMode("ADDRESS_AND_COUNT");
                setFeedback(null);
              }}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition ${
                orderMode === "ADDRESS_AND_COUNT"
                  ? "bg-cyan-500/15 text-cyan-300"
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              Dirección + cantidad
            </button>
          </div>

          {orderMode === "ADDRESS_AND_COUNT" && (
            <div className="relative">
              <Navigation
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              />

              <input
                type="text"
                value={destinationAddress}
                onChange={(event) => {
                  setDestinationAddress(event.target.value);
                  setFeedback(null);
                }}
                placeholder="Dirección de envío..."
                className="w-full rounded-lg border border-white/10 bg-[#090d14] py-2 pl-8 pr-8 text-xs text-white outline-none transition placeholder:text-zinc-600 focus:border-cyan-400"
              />

              {destinationAddress && (
                <button
                  type="button"
                  onClick={() => setDestinationAddress("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 transition hover:text-white"
                  aria-label="Limpiar dirección"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#090d14] p-1.5">
            <button
              type="button"
              onClick={() => updateStopCount(stopCount - 1)}
              disabled={stopCount <= 1}
              className="flex h-8 w-9 items-center justify-center rounded-md bg-white/[0.05] text-base text-white transition hover:bg-white/10 disabled:opacity-30"
              aria-label="Quitar entrega"
            >
              −
            </button>

            <div className="text-center">
              <p className="text-lg font-semibold leading-none tabular-nums text-white">
                {stopCount}
              </p>
              <p className="mt-1 text-[10px] text-zinc-500">
                {stopCount === 1 ? "Stop" : "Stops"}
              </p>
            </div>

            <button
              type="button"
              onClick={() => updateStopCount(stopCount + 1)}
              disabled={stopCount >= MAX_STOPS}
              className="flex h-8 w-9 items-center justify-center rounded-md bg-cyan-500/15 text-cyan-400 transition hover:bg-cyan-500/25 disabled:opacity-30"
              aria-label="Agregar entrega"
            >
              <Plus size={16} />
            </button>
          </div>

          <p className="text-[10px] text-zinc-600">
            {orderMode === "ADDRESS_AND_COUNT"
              ? stopCount === 1
                ? "Se creará 1 stop con la dirección indicada."
                : "El primer stop llevará la dirección y el resto quedará pendiente."
              : "Todos los destinos quedarán pendientes de completar."}
          </p>
        </section>

        {/* NOTAS */}
        <section className="space-y-1.5">
          <label className="text-xs font-semibold text-zinc-300">
            Indicaciones
            <span className="ml-1 font-normal text-zinc-500">(opcional)</span>
          </label>

          <textarea
            rows={2}
            value={notes}
            onChange={(event) => {
              setNotes(event.target.value);
              setFeedback(null);
            }}
            placeholder="Ej: Retirar todos los paquetes en el comercio..."
            className="w-full resize-none rounded-lg border border-white/10 bg-[#090d14] px-3 py-2 text-xs text-white outline-none transition placeholder:text-zinc-600 focus:border-cyan-400"
          />
        </section>

        {/* FEEDBACK */}
        {feedback && (
          <div
            className={`rounded-lg border px-3 py-2 text-[11px] ${
              feedback.type === "success"
                ? "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-400"
                : "border-red-500/20 bg-red-500/[0.06] text-red-400"
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* CREAR */}
        <button
          type="submit"
          disabled={creatingOrder || !selectedOrigin}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2.5 text-xs font-semibold text-[#07111b] transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {creatingOrder ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <PackagePlus size={15} />
          )}

          {creatingOrder ? "Creando pedido..." : "Crear pedido"}
        </button>
      </form>
    </aside>
  );
}
