"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertCircle,
  ArrowRight,
  Bike,
  Building2,
  Calculator,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MapPin,
  Navigation2,
  Package,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Store,
  X,
} from "lucide-react";
import { EsriProvider } from "leaflet-geosearch";

import { db } from "@/mini-back/infrastructure/dexie/db";
import type { LocalLogisticsOrigin } from "@/mini-back/infrastructure/dexie/schemas/local-logistics-origin";
import type { DestinationCoordinates } from "@/features/dispath-control/components/commands/table/components/command-detail/command-detail/types";
import { searchLocation } from "@/utils/search-location";
import type { LocationSuggestion } from "@/utils/delivery.types";
import { apiPost } from "@/lib/apiFetch";
import {
  fetchDeliveryQuoteFromApi,
  type FetchDeliveryQuoteResponse,
  type PricingConditionsInput,
} from "@/mini-back/infrastructure/network/delivery-quote/delivery-quote.api";
import {
  buildQuoteCacheKey,
  getQuoteFromCache,
  saveQuoteToCache,
} from "@/mini-back/infrastructure/cache/delivery-quote-cache";
import { destinationDistance } from "@/mini-back/orchestrators/quote-delivery/quote-delivery.service";

const QuoteRoutePreviewMap = dynamic(
  () =>
    import("./QuoteRoutePreviewMap").then((m) => m.QuoteRoutePreviewMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-56 w-full items-center justify-center rounded-xl border border-white/[0.08] bg-[#080d15] text-xs text-zinc-500">
        Cargando mapa...
      </div>
    ),
  },
);

export type GeocodeResult =
  | { success: true; coordinates: DestinationCoordinates }
  | { success: false; reason: "EMPTY" | "NOT_FOUND" | "ERROR" };

export interface QuickQuoteCardProps {
  deliveryCompanyId?: string | null;
}

interface CourierRequestPayload {
  quantity: 1;
  deliveryCompanyId: string;
  originId: string;
  originName: string;
  originAddress: string;
  address: string | null;
  destinationLatitude: number | null;
  destinationLongitude: number | null;
  distanceKm: number | null;
  quotedCost: number | null;
  isManualDistance?: boolean;
}

type QuoteSource = "CACHE" | "API" | "MANUAL" | null;
type CopiedField = "ORIGIN" | "DESTINATION" | null;

const DEFAULT_PRICING_CONDITIONS: Required<PricingConditionsInput> = {
  demandLevel: "NORMAL",
  weatherLevel: "NORMAL",
  serviceSuspended: false,
};

const CDU_BOUNDS = {
  minLat: -32.545,
  maxLat: -32.425,
  minLon: -58.32,
  maxLon: -58.175,
};

function hasValidCoordinates(
  coords: Partial<DestinationCoordinates> | null | undefined,
): coords is DestinationCoordinates {
  return (
    typeof coords?.latitude === "number" &&
    typeof coords?.longitude === "number" &&
    Number.isFinite(coords.latitude) &&
    Number.isFinite(coords.longitude) &&
    !(coords.latitude === 0 && coords.longitude === 0)
  );
}

function getBarrioCoordinates(
  item: LocationSuggestion | undefined,
): DestinationCoordinates | null {
  if (!item || item.type !== "BARRIO") return null;
  return hasValidCoordinates(item)
    ? { latitude: item.latitude, longitude: item.longitude }
    : null;
}

function isInsideCduBounds(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= CDU_BOUNDS.minLat &&
    latitude <= CDU_BOUNDS.maxLat &&
    longitude >= CDU_BOUNDS.minLon &&
    longitude <= CDU_BOUNDS.maxLon
  );
}

function cleanAddress(address: string): string {
  return address
    .replace(
      /concepción del uruguay|concepcion del uruguay|entre ríos|entre rios|argentina/gi,
      "",
    )
    .replace(/,\s*$/, "")
    .trim();
}

const esriProvider = new EsriProvider({
  params: {
    searchExtent: JSON.stringify({
      xmin: CDU_BOUNDS.minLon,
      ymin: CDU_BOUNDS.minLat,
      xmax: CDU_BOUNDS.maxLon,
      ymax: CDU_BOUNDS.maxLat,
      spatialReference: { wkid: 4326 },
    }),
  },
});

async function geocodeAddress(rawAddress: string): Promise<GeocodeResult> {
  const address = rawAddress.trim();
  if (!address) return { success: false, reason: "EMPTY" };

  try {
    const clean = cleanAddress(address);
    const query = `${clean || address}, Concepción del Uruguay, Entre Ríos, Argentina`;
    const response = await esriProvider.search({ query });

    const match = (response ?? []).find((item) =>
      isInsideCduBounds(Number(item.y), Number(item.x)),
    );

    if (!match) return { success: false, reason: "NOT_FOUND" };

    return {
      success: true,
      coordinates: {
        latitude: Number(match.y),
        longitude: Number(match.x),
      },
    };
  } catch {
    return { success: false, reason: "ERROR" };
  }
}

async function submitCourierRequest(payload: CourierRequestPayload): Promise<void> {
  await apiPost("/delivery-commands/quick-request", payload);
}

function extractTrailingNumber(raw: string): string {
  const match = raw.trim().match(/(\s+\d+[a-zA-Z0-9/-]*)$/);
  return match ? match[1] : "";
}

const formatPrice = (price: number) => `$${price.toLocaleString("es-AR")}`;

function getOriginKey(origin: LocalLogisticsOrigin) {
  return origin.id ?? origin.idTemp;
}

function parseDistanceInput(value: string): number | null {
  const normalized = value.replace(",", ".").trim();
  if (!normalized) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

export function QuickQuoteCard({ deliveryCompanyId }: QuickQuoteCardProps) {
  const origins =
    useLiveQuery<LocalLogisticsOrigin[]>(async () => {
      const all = await db.logisticsOrigin.toArray();
      return all.filter((o) => {
        if (!o.isActive) return false;
        if (deliveryCompanyId && o.deliveryCompanyId !== deliveryCompanyId) {
          return false;
        }
        return true;
      });
    }, [deliveryCompanyId]) ?? [];

  const [selectedOriginKey, setSelectedOriginKey] = useState("");
  const [address, setAddress] = useState("");
  const [isQuoting, setIsQuoting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [error, setError] = useState("");
  const [coordinates, setCoordinates] =
    useState<DestinationCoordinates | null>(null);
  const [baseQuote, setBaseQuote] = useState<FetchDeliveryQuoteResponse | null>(
    null,
  );
  const [manualDistanceInput, setManualDistanceInput] = useState("");
  const [isManualDistance, setIsManualDistance] = useState(false);
  const [quoteSource, setQuoteSource] = useState<QuoteSource>(null);
  const [copiedField, setCopiedField] = useState<CopiedField>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
  const [showMap, setShowMap] = useState(false);

  const addressInputRef = useRef<HTMLInputElement>(null);
  const autocompleteBoxRef = useRef<HTMLDivElement>(null);
  const copyTimeoutRef = useRef<number | null>(null);

  const activeOrigin = useMemo(() => {
    if (origins.length === 0) return null;
    return (
      origins.find((o) => getOriginKey(o) === selectedOriginKey) ?? origins[0]
    );
  }, [origins, selectedOriginKey]);

  const originCoords = useMemo<DestinationCoordinates | null>(() => {
    if (
      activeOrigin &&
      hasValidCoordinates({
        latitude: activeOrigin.latitude,
        longitude: activeOrigin.longitude,
      })
    ) {
      return {
        latitude: activeOrigin.latitude,
        longitude: activeOrigin.longitude,
      };
    }
    return null;
  }, [activeOrigin]);

  const effectiveQuote = useMemo<FetchDeliveryQuoteResponse | null>(() => {
    if (isManualDistance) {
      const parsed = parseDistanceInput(manualDistanceInput);
      if (parsed === null) return baseQuote;

      const manualPrice = destinationDistance(parsed);
      return {
        price: manualPrice,
        basePrice: baseQuote?.basePrice ?? manualPrice,
        distanceKm: parsed,
        measuredDistanceKm: baseQuote?.measuredDistanceKm ?? parsed,
        distanceCalculationMethod:
          baseQuote?.distanceCalculationMethod ?? "HAVERSINE",
        distanceAdjustmentKm: baseQuote?.distanceAdjustmentKm ?? 0,
        appliedAdditionalPercentage: baseQuote?.appliedAdditionalPercentage ?? 0,
        configVersion: baseQuote?.configVersion,
      };
    }

    return baseQuote;
  }, [isManualDistance, manualDistanceInput, baseQuote]);

  const isBusy = isQuoting || isSubmitting;
  const hasDestination = Boolean(address.trim());
  const canShowMap = Boolean(
    originCoords && coordinates && effectiveQuote,
  );

  const trailingNumber = useMemo(
    () => extractTrailingNumber(address),
    [address],
  );

  const suggestions = useMemo(
    () =>
      address.trim().length < 2 ? [] : searchLocation(address).slice(0, 6),
    [address],
  );

  const showDropdown = suggestionsOpen && suggestions.length > 0;

  useEffect(() => {
    addressInputRef.current?.focus();
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        autocompleteBoxRef.current &&
        !autocompleteBoxRef.current.contains(event.target as Node)
      ) {
        setSuggestionsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    if (!confirmModalOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        setConfirmModalOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmModalOpen, isSubmitting]);

  const handleCopyAddress = async (
    value: string | undefined,
    field: Exclude<CopiedField, null>,
  ) => {
    const text = value?.trim();
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      if (copyTimeoutRef.current !== null) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedField(null);
      }, 1500);
    } catch {
      setError("No se pudo copiar la dirección al portapapeles.");
    }
  };

  const resetQuoteState = () => {
    setCoordinates(null);
    setBaseQuote(null);
    setManualDistanceInput("");
    setIsManualDistance(false);
    setQuoteSource(null);
    setError("");
    setSentSuccess(false);
    setShowMap(false);
  };

  const applyQuoteResult = (
    quoteData: FetchDeliveryQuoteResponse,
    source: Exclude<QuoteSource, "MANUAL" | null>,
  ) => {
    setBaseQuote(quoteData);
    setManualDistanceInput(quoteData.distanceKm.toFixed(2));
    setIsManualDistance(false);
    setQuoteSource(source);
  };

  const handleManualDistanceChange = (value: string) => {
    setManualDistanceInput(value);
    setError("");

    const trimmed = value.trim();
    if (!trimmed) {
      setIsManualDistance(false);
      setQuoteSource(baseQuote ? "API" : null);
      return;
    }

    const parsed = parseDistanceInput(value);
    if (parsed === null) {
      setError("Ingresá una distancia válida mayor o igual a 0 km.");
      return;
    }

    setIsManualDistance(true);
    setQuoteSource("MANUAL");
  };

  const applySuggestion = (item: LocationSuggestion) => {
    const nextValue = trailingNumber
      ? `${item.name}${trailingNumber}`
      : item.type === "CALLE"
        ? `${item.name} `
        : item.name;

    const barrioCoords = getBarrioCoordinates(item);

    setAddress(nextValue);
    setBaseQuote(null);
    setManualDistanceInput("");
    setIsManualDistance(false);
    setQuoteSource(null);
    setError("");
    setSentSuccess(false);
    setCoordinates(barrioCoords);
    setSuggestionsOpen(false);
    setActiveSuggestionIndex(0);
    addressInputRef.current?.focus();
  };

  const resolveDestinationCoords = async (
    rawAddress: string,
    presetCoords?: DestinationCoordinates | null,
  ): Promise<DestinationCoordinates> => {
    if (hasValidCoordinates(presetCoords)) return presetCoords;

    const normalized = rawAddress.trim().toLowerCase();
    const savedAddresses = await db.deliveryAddresses.toArray();
    const matchedSaved = savedAddresses.find(
      (a) => a.address?.trim().toLowerCase() === normalized,
    );

    if (
      matchedSaved &&
      hasValidCoordinates({
        latitude: matchedSaved.latitude,
        longitude: matchedSaved.longitude,
      })
    ) {
      return {
        latitude: matchedSaved.latitude,
        longitude: matchedSaved.longitude,
      };
    }

    const matchedBarrio = getBarrioCoordinates(searchLocation(rawAddress)[0]);
    if (matchedBarrio) return matchedBarrio;

    const geo = await geocodeAddress(rawAddress);
    if (!geo.success) {
      throw new Error(
        geo.reason === "NOT_FOUND"
          ? "No se encontró la dirección."
          : "Error al consultar las coordenadas.",
      );
    }

    return geo.coordinates;
  };

  const fetchOrGetCachedQuote = async (
    origin: LocalLogisticsOrigin,
    targetCoords: DestinationCoordinates,
  ) => {
    const cacheKey = buildQuoteCacheKey(
      origin,
      targetCoords,
      DEFAULT_PRICING_CONDITIONS,
    );

    const cached = await getQuoteFromCache(cacheKey);
    if (cached) {
      return {
        quoteData: cached,
        source: "CACHE" as const,
      };
    }

    const quoteData = await fetchDeliveryQuoteFromApi({
      origin: {
        latitude: origin.latitude,
        longitude: origin.longitude,
      },
      destination: targetCoords,
      conditions: DEFAULT_PRICING_CONDITIONS,
    });

    await saveQuoteToCache(cacheKey, quoteData);

    return {
      quoteData,
      source: "API" as const,
    };
  };

  const resolveQuoteForAddress = async (
    rawAddress: string,
    presetCoords?: DestinationCoordinates | null,
  ) => {
    if (!activeOrigin || !originCoords) {
      throw new Error("No hay ningún negocio de origen válido seleccionado.");
    }

    const targetCoords = await resolveDestinationCoords(
      rawAddress,
      presetCoords,
    );

    const { quoteData, source } = await fetchOrGetCachedQuote(
      activeOrigin,
      targetCoords,
    );

    return { coords: targetCoords, quoteData, source };
  };

  const handleMapDestinationChange = async (
    newCoords: DestinationCoordinates,
  ) => {
    if (isBusy || !activeOrigin || !originCoords) return;

    setCoordinates(newCoords);
    setError("");
    setSentSuccess(false);
    setIsQuoting(true);

    try {
      const { quoteData, source } = await fetchOrGetCachedQuote(
        activeOrigin,
        newCoords,
      );
      applyQuoteResult(quoteData, source);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo recalcular la tarifa para la nueva ubicación.",
      );
    } finally {
      setIsQuoting(false);
    }
  };

  const handleQuote = async () => {
    if (isBusy) return;

    setSuggestionsOpen(false);

    const trimmed = address.trim();
    if (!trimmed) {
      setError("Ingresá una dirección.");
      return;
    }

    setIsQuoting(true);
    setError("");
    setBaseQuote(null);
    setManualDistanceInput("");
    setIsManualDistance(false);
    setQuoteSource(null);
    setSentSuccess(false);

    try {
      const { coords, quoteData, source } = await resolveQuoteForAddress(
        trimmed,
        coordinates,
      );
      setCoordinates(coords);
      applyQuoteResult(quoteData, source);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cotizar.");
    } finally {
      setIsQuoting(false);
    }
  };

  const handlePrepareRequest = async () => {
    if (isBusy) return;

    setSuggestionsOpen(false);
    setError("");

    const trimmed = address.trim();

    if (trimmed && (!hasValidCoordinates(coordinates) || !effectiveQuote)) {
      setIsQuoting(true);

      try {
        const { coords, quoteData, source } = await resolveQuoteForAddress(
          trimmed,
          coordinates,
        );
        setCoordinates(coords);
        applyQuoteResult(quoteData, source);
        setConfirmModalOpen(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : "No se pudo cotizar.");
      } finally {
        setIsQuoting(false);
      }

      return;
    }

    setConfirmModalOpen(true);
  };

  const handleConfirmSendToBase = async () => {
    if (isSubmitting || !activeOrigin) return;

    setIsSubmitting(true);
    setError("");

    try {
      const trimmed = address.trim();
      const activeCoordinates = trimmed || coordinates ? coordinates : null;
      const activeQuote = effectiveQuote;

      await submitCourierRequest({
        quantity: 1,
        deliveryCompanyId:
          deliveryCompanyId ?? activeOrigin.deliveryCompanyId,
        originId: getOriginKey(activeOrigin),
        originName: activeOrigin.name,
        originAddress: activeOrigin.address,
        address: trimmed || null,
        destinationLatitude: activeCoordinates?.latitude ?? null,
        destinationLongitude: activeCoordinates?.longitude ?? null,
        distanceKm: activeQuote?.distanceKm ?? null,
        quotedCost: activeQuote?.price ?? null,
        isManualDistance,
      });

      setConfirmModalOpen(false);
      setAddress("");
      resetQuoteState();
      setSentSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo enviar el pedido.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const quoteBadgeText =
    quoteSource === "MANUAL"
      ? "Distancia manual"
      : quoteSource === "CACHE"
        ? "Desde caché local"
        : "Cotización calculada";

  return (
    <>
      <section className="w-full overflow-visible rounded-2xl border border-white/[0.08] bg-[#0d131d] text-zinc-100 shadow-xl">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.78fr)]">
          <div className="min-w-0 space-y-6 p-4 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                <Bike className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                  Hunay Go
                </p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight text-white">
                  Calcular envío
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  Indicá el destino para conocer cuánto cuesta el envío.
                </p>
              </div>
            </div>

            {!activeOrigin && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] p-3 text-xs text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                No hay negocios de origen activos disponibles para cotizar.
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="quick-quote-origin"
                  className="text-xs font-medium text-zinc-300"
                >
                  Punto de retiro
                </label>
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-600">
                  Origen
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#080d15] px-3 transition focus-within:border-cyan-400/40 focus-within:ring-2 focus-within:ring-cyan-400/10">
                <Store className="h-4 w-4 shrink-0 text-cyan-300" />
                <select
                  id="quick-quote-origin"
                  value={activeOrigin ? getOriginKey(activeOrigin) : ""}
                  onChange={(e) => {
                    setSelectedOriginKey(e.target.value);
                    resetQuoteState();
                  }}
                  disabled={isBusy || origins.length === 0}
                  className="h-12 min-w-0 flex-1 bg-transparent text-sm font-medium text-zinc-100 outline-none disabled:text-zinc-600"
                >
                  {origins.length === 0 ? (
                    <option value="" className="bg-[#0d131d] text-zinc-400">
                      No hay negocios activos
                    </option>
                  ) : (
                    origins.map((origin) => {
                      const key = getOriginKey(origin);
                      return (
                        <option
                          key={key}
                          value={key}
                          className="bg-[#0d131d] text-zinc-200"
                        >
                          {origin.name} — {origin.address}
                        </option>
                      );
                    })
                  )}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    void handleCopyAddress(activeOrigin?.address, "ORIGIN")
                  }
                  disabled={!activeOrigin?.address}
                  title="Copiar dirección de origen"
                  aria-label="Copiar dirección de origen"
                  className="rounded-lg p-2 text-zinc-500 transition hover:bg-white/[0.06] hover:text-cyan-300 disabled:opacity-30"
                >
                  {copiedField === "ORIGIN" ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
              {activeOrigin?.address && (
                <p className="flex items-center gap-1.5 pl-1 text-[11px] text-zinc-500">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{activeOrigin.address}</span>
                </p>
              )}
            </div>

            <div ref={autocompleteBoxRef} className="relative space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="quick-quote-address"
                  className="text-xs font-medium text-zinc-300"
                >
                  ¿A dónde lo enviamos?
                </label>
                <span className="text-[10px] font-medium uppercase tracking-wider text-zinc-600">
                  Destino
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#080d15] px-3 transition focus-within:border-cyan-400/50 focus-within:ring-2 focus-within:ring-cyan-400/10">
                <MapPin className="h-4 w-4 shrink-0 text-rose-400" />
                <input
                  ref={addressInputRef}
                  id="quick-quote-address"
                  value={address}
                  onChange={(event) => {
                    setAddress(event.target.value);
                    resetQuoteState();
                    setSuggestionsOpen(true);
                    setActiveSuggestionIndex(0);
                  }}
                  onFocus={() => setSuggestionsOpen(true)}
                  onKeyDown={(event) => {
                    if (showDropdown) {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        setActiveSuggestionIndex((prev) =>
                          Math.min(prev + 1, suggestions.length - 1),
                        );
                        return;
                      }

                      if (event.key === "ArrowUp") {
                        event.preventDefault();
                        setActiveSuggestionIndex((prev) =>
                          Math.max(prev - 1, 0),
                        );
                        return;
                      }

                      if (event.key === "Enter") {
                        event.preventDefault();
                        const chosen =
                          suggestions[activeSuggestionIndex] ?? suggestions[0];
                        if (chosen) applySuggestion(chosen);
                        return;
                      }

                      if (event.key === "Escape") {
                        setSuggestionsOpen(false);
                        return;
                      }
                    }

                    if (event.key === "Enter" && address.trim()) {
                      event.preventDefault();
                      void handleQuote();
                    }
                  }}
                  placeholder="Calle y altura o barrio..."
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={showDropdown}
                  aria-controls="quick-quote-suggestions"
                  aria-autocomplete="list"
                  disabled={isBusy}
                  className="h-12 min-w-0 flex-1 bg-transparent text-sm text-zinc-100 outline-none placeholder:text-zinc-600"
                />

                {address && !isBusy && (
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setAddress("");
                      resetQuoteState();
                      setSuggestionsOpen(false);
                      addressInputRef.current?.focus();
                    }}
                    aria-label="Limpiar destino"
                    className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-white/[0.06] hover:text-zinc-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopyAddress(address, "DESTINATION")}
                  disabled={!hasDestination}
                  title="Copiar dirección de destino"
                  aria-label="Copiar dirección de destino"
                  className="rounded-lg p-2 text-zinc-500 transition hover:bg-white/[0.06] hover:text-cyan-300 disabled:opacity-30"
                >
                  {copiedField === "DESTINATION" ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              {showDropdown && (
                <div
                  id="quick-quote-suggestions"
                  role="listbox"
                  className="absolute left-0 right-0 top-full z-40 mt-2 max-h-60 overflow-y-auto rounded-xl border border-white/10 bg-[#111a27] p-1.5 shadow-2xl"
                >
                  {suggestions.map((item, index) => {
                    const selected = index === activeSuggestionIndex;
                    const isBarrio = item.type === "BARRIO";

                    return (
                      <button
                        key={`${item.type}-${item.id}-${index}`}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveSuggestionIndex(index)}
                        onClick={() => applySuggestion(item)}
                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition ${
                          selected
                            ? "bg-cyan-500/10 text-cyan-100"
                            : "text-zinc-200 hover:bg-white/[0.05]"
                        }`}
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-cyan-300">
                          {isBarrio ? (
                            <Building2 className="h-4 w-4" />
                          ) : (
                            <MapPin className="h-4 w-4" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">
                          {item.name}
                          {trailingNumber}
                        </span>
                        <span className="text-[10px] text-zinc-500">
                          {isBarrio ? "Barrio" : "Calle"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {!hasDestination && (
                <p className="flex items-center gap-1.5 pl-1 text-[11px] text-zinc-500">
                  <Bike className="h-3.5 w-3.5" />
                  También podés solicitar un cadete sin indicar dirección.
                </p>
              )}
            </div>

            {canShowMap && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowMap((value) => !value)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.025] px-3 py-3 text-left transition hover:border-cyan-400/20 hover:bg-cyan-400/[0.04]"
                  aria-expanded={showMap}
                >
                  <span className="flex items-center gap-2 text-xs font-medium text-zinc-300">
                    <MapPin className="h-4 w-4 text-cyan-300" />
                    Ajustar ubicación en el mapa
                  </span>
                  <span className="text-[11px] text-cyan-300">
                    {showMap ? "Ocultar mapa" : "Ver mapa"}
                  </span>
                </button>

                {showMap && originCoords && coordinates && (
                  <QuoteRoutePreviewMap
                    origin={originCoords}
                    originLabel={activeOrigin?.name ?? "Origen"}
                    destination={coordinates}
                    destinationLabel={address.trim() || "Destino (arrastrable)"}
                    editable={!isBusy}
                    onDestinationChange={(coords) =>
                      void handleMapDestinationChange(coords)
                    }
                  />
                )}
              </div>
            )}

            <details className="group rounded-xl border border-white/[0.08] bg-white/[0.02]">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 text-xs font-medium text-zinc-400 transition hover:text-zinc-200 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Ajustes avanzados
                </span>
                <span className="text-[10px] text-zinc-600 group-open:hidden">
                  Opcional
                </span>
                <span className="hidden text-[10px] text-zinc-600 group-open:inline">
                  Cerrar
                </span>
              </summary>

              <div className="space-y-2 border-t border-white/[0.06] p-3">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="quick-quote-manual-km"
                    className="text-xs font-medium text-zinc-300"
                  >
                    Corregir distancia manualmente
                  </label>
                  {isManualDistance && baseQuote && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualDistance(false);
                        setManualDistanceInput(baseQuote.distanceKm.toFixed(2));
                        setQuoteSource("API");
                        setError("");
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan-300 hover:text-cyan-200"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restaurar
                    </button>
                  )}
                </div>

                <div className="flex items-center rounded-lg border border-white/10 bg-[#080d15] px-3 focus-within:border-cyan-400/40">
                  <Navigation2 className="h-4 w-4 shrink-0 text-cyan-300" />
                  <input
                    id="quick-quote-manual-km"
                    type="text"
                    inputMode="decimal"
                    value={manualDistanceInput}
                    onChange={(e) => handleManualDistanceChange(e.target.value)}
                    placeholder="Ej. 2,4"
                    disabled={isBusy}
                    className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm text-zinc-100 tabular-nums outline-none placeholder:text-zinc-600"
                  />
                  <span className="text-xs text-zinc-500">km</span>
                </div>
                <p className="text-[10px] leading-relaxed text-zinc-500">
                  La distancia ingresada recalcula la tarifa y reemplaza el
                  recorrido calculado automáticamente.
                </p>
              </div>
            </details>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.07] p-3 text-xs leading-relaxed text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {sentSuccess && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] p-3 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Solicitud enviada correctamente a la base.
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2 lg:hidden">
              <button
                type="button"
                onClick={() => void handleQuote()}
                disabled={isBusy || !activeOrigin || !hasDestination}
                className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isQuoting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Calculator className="h-4 w-4 text-cyan-300" />
                )}
                Cotizar tarifa
              </button>
              <button
                type="button"
                onClick={() => void handlePrepareRequest()}
                disabled={isBusy || !activeOrigin}
                className="flex h-12 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-[#07111b] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isQuoting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bike className="h-4 w-4" />
                )}
                Solicitar cadete
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <aside className="flex min-w-0 flex-col border-t border-white/[0.07] bg-[#080d15]/70 p-4 sm:p-6 lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-300">
                Resumen de cotización
              </span>
              {effectiveQuote && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/[0.07] px-2 py-1 text-[10px] font-medium text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Calculada
                </span>
              )}
            </div>

            {effectiveQuote ? (
              <div className="mt-5 rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-cyan-400/[0.10] to-transparent p-4 sm:p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200/70">
                  Tarifa estimada
                </p>
                <p className="mt-2 text-4xl font-bold tracking-tight text-white tabular-nums sm:text-5xl">
                  {formatPrice(effectiveQuote.price)}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3">
                  <span className="flex items-center gap-2 text-xs text-zinc-400">
                    <Navigation2 className="h-4 w-4 text-cyan-300" />
                    Distancia
                  </span>
                  <span className="text-sm font-semibold text-zinc-100 tabular-nums">
                    {effectiveQuote.distanceKm.toFixed(2)} km
                  </span>
                </div>
                <p className="mt-3 text-[10px] leading-relaxed text-zinc-500">
                  {quoteSource === "MANUAL"
                    ? "Precio recalculado con la distancia ingresada manualmente."
                    : quoteSource === "CACHE"
                      ? "Resultado recuperado de la caché local."
                      : "Precio calculado según la distancia y las condiciones actuales."}
                </p>
              </div>
            ) : (
              <div className="mt-5 flex min-h-40 flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.10] bg-white/[0.015] px-5 py-7 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.04] text-zinc-500">
                  <Calculator className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-medium text-zinc-300">
                  Tu tarifa aparecerá acá
                </p>
                <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-zinc-500">
                  Ingresá una dirección y calculá el costo estimado del envío.
                </p>
              </div>
            )}

            <div className="mt-4 hidden space-y-2 lg:block">
              <button
                type="button"
                onClick={() => void handleQuote()}
                disabled={isBusy || !activeOrigin || !hasDestination}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isQuoting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Calculator className="h-4 w-4 text-cyan-300" />
                )}
                Cotizar tarifa
              </button>
              <button
                type="button"
                onClick={() => void handlePrepareRequest()}
                disabled={isBusy || !activeOrigin}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-[#07111b] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isQuoting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Bike className="h-4 w-4" />
                )}
                Solicitar cadete
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 border-t border-white/[0.07] pt-4">
              <div className="flex items-start gap-2 text-[11px] leading-relaxed text-zinc-500">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-600" />
                La tarifa es estimada. El envío se solicita a la base únicamente
                cuando confirmás la operación.
              </div>
            </div>
          </aside>
        </div>
      </section>

      {confirmModalOpen && (
        <div
          className="fixed inset-0 z-[1100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-5"
          onClick={() => !isSubmitting && setConfirmModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-base-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0d131d] text-zinc-100 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
                  Hunay Go
                </p>
                <h3 id="confirm-base-title" className="mt-1 text-base font-semibold">
                  Confirmar solicitud
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                disabled={isSubmitting}
                aria-label="Cerrar"
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/[0.06] hover:text-zinc-200 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-xl border border-white/[0.07] bg-[#080d15] p-3">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-cyan-400/10 text-cyan-300">
                    <Store className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-zinc-100">
                      {activeOrigin?.name ?? "Origen"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-500">
                      {activeOrigin?.address ?? "Solicitud a la base"}
                    </p>
                  </div>
                </div>
                <div className="my-3 ml-4 h-5 border-l border-dashed border-white/20" />
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-400/10 text-rose-300">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                      Destino
                    </p>
                    <p className="mt-1 break-words text-xs font-medium text-zinc-200">
                      {hasDestination ? address.trim() : "Sin dirección"}
                    </p>
                  </div>
                </div>
              </div>

              {effectiveQuote && (
                <div className="flex items-center justify-between rounded-xl border border-cyan-400/15 bg-cyan-400/[0.06] p-4">
                  <div>
                    <p className="text-[10px] text-zinc-500">
                      Distancia {isManualDistance ? "manual" : "estimada"}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-zinc-100">
                      {effectiveQuote.distanceKm.toFixed(2)} km
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-500">Tarifa estimada</p>
                    <p className="mt-1 text-2xl font-bold text-cyan-300 tabular-nums">
                      {formatPrice(effectiveQuote.price)}
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-xs text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {error}
                </div>
              )}
            </div>

            <div className="flex gap-2 border-t border-white/[0.06] bg-[#0b111a] p-4">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                disabled={isSubmitting}
                className="h-11 flex-1 rounded-xl border border-white/10 bg-white/[0.03] text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.07] disabled:opacity-50"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmSendToBase()}
                disabled={isSubmitting}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-400 text-xs font-bold text-[#07111b] transition hover:bg-cyan-300 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Confirmar envío
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}