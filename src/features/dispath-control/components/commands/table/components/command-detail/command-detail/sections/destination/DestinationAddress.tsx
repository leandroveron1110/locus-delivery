"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RefObject, KeyboardEvent, MouseEvent } from "react";
import dynamic from "next/dynamic";
import { EsriProvider } from "leaflet-geosearch";
import {
  MapPin,
  Search,
  X,
  Loader2,
  Eye,
  EyeOff,
  Building,
  Check,
  LocateFixed,
} from "lucide-react";

import { inputCls } from "../../constants";
import { searchLocation } from "@/utils/search-location";

const DestinationMapPicker = dynamic(
  () => import("./DestinationMapPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center rounded-xl border border-white/10 bg-[#090d14] text-xs text-zinc-400">
        Cargando mapa...
      </div>
    ),
  }
);

export interface DestinationCoordinates {
  latitude: number;
  longitude: number;
}

interface Props {
  value: string;
  location: DestinationCoordinates | null;
  selectedNodeId: string | null;
  confirmed?: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (value: string) => void;
  onLocationFound: (location: DestinationCoordinates | null) => void;
  onNodeSelect: (id: string | null, name: string | null) => void;
  onConfirm?: (confirmed: boolean) => void;
}

// Límites de Concepción del Uruguay
const CDU_BOUNDS = {
  minLat: -32.545,
  maxLat: -32.425,
  minLon: -58.32,
  maxLon: -58.175,
};

const CDU_CENTER: [number, number] = [-32.4846, -58.2321];

function isInsideCdu(lat: number, lon: number): boolean {
  return (
    lat >= CDU_BOUNDS.minLat &&
    lat <= CDU_BOUNDS.maxLat &&
    lon >= CDU_BOUNDS.minLon &&
    lon <= CDU_BOUNDS.maxLon
  );
}

export function DestinationAddress({
  value,
  location,
  selectedNodeId,
  confirmed = false,
  inputRef,
  onChange,
  onLocationFound,
  onNodeSelect,
  onConfirm,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualAdjusted, setManualAdjusted] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const providerRef = useRef<EsriProvider | null>(null);

  const results = useMemo(
    () => searchLocation(value).slice(0, 6),
    [value]
  );

  const showSuggestions = isOpen && value.trim().length > 0;
  const hasLocation = location !== null;

  if (!providerRef.current) {
    providerRef.current = new EsriProvider({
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
  }

  useEffect(() => {
    const handleOutsideClick = (event: globalThis.MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const resetLocationState = useCallback(() => {
    onLocationFound(null);
    onNodeSelect(null, null);
    onConfirm?.(false);
    setManualAdjusted(false);
    setMapOpen(false);
    setError(null);
  }, [onLocationFound, onNodeSelect, onConfirm]);

  const handleChange = useCallback(
    (nextValue: string) => {
      onChange(nextValue);
      resetLocationState();
      setActiveIndex(0);
    },
    [onChange, resetLocationState]
  );

  const runSearchAddress = useCallback(
    async (rawInput: string) => {
      const raw = rawInput.trim();

      if (!raw) {
        setError("Escribí una dirección o barrio para buscar.");
        return;
      }

      setError(null);
      setManualAdjusted(false);
      onConfirm?.(false);
      setSearching(true);
      onLocationFound(null);

      try {
        const clean = raw
          .replace(
            /concepción del uruguay|concepcion del uruguay|entre ríos|entre rios|argentina/gi,
            ""
          )
          .replace(/,\s*$/, "")
          .trim();

        const query = `${clean || raw}, Concepción del Uruguay, Entre Ríos, Argentina`;
        const response = await providerRef.current?.search({ query });

        const match = (response ?? []).find((item) => {
          const lat = Number(item.y);
          const lon = Number(item.x);

          return (
            Number.isFinite(lat) &&
            Number.isFinite(lon) &&
            isInsideCdu(lat, lon)
          );
        });

        if (!match) {
          setMapOpen(false);
          setError(
            "No encontramos esa ubicación en Concepción del Uruguay. Revisá el texto o abrí el mapa para marcarla."
          );
          return;
        }

        onLocationFound({
          latitude: Number(match.y),
          longitude: Number(match.x),
        });
        // Queda colapsado por defecto para no frenar el flujo rápido;
        // se abre con un clic solo si hace falta acomodar el punto.
        setMapOpen(false);
        setIsOpen(false);
      } catch {
        setMapOpen(false);
        setError(
          "Error al consultar ubicación. Reintentá o marcá en el mapa."
        );
      } finally {
        setSearching(false);
      }
    },
    [onLocationFound, onConfirm]
  );

  const selectSuggestion = useCallback(
    (name: string) => {
      onChange(name);
      resetLocationState();
      setActiveIndex(0);
      setIsOpen(false);
      void runSearchAddress(name);
    },
    [onChange, resetLocationState, runSearchAddress]
  );

  const handleClear = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    handleChange("");
    setIsOpen(true);
    inputRef.current?.focus();
  };

  const handleMapLocationChange = useCallback(
    (latitude: number, longitude: number) => {
      if (!isInsideCdu(latitude, longitude)) {
        setError("El punto marcado está fuera de Concepción del Uruguay.");
        return;
      }

      setError(null);
      setManualAdjusted(true);
      onConfirm?.(false);
      onLocationFound({ latitude, longitude });
    },
    [onLocationFound, onConfirm]
  );

  const handleConfirmClick = () => {
    if (!hasLocation) return;
    onConfirm?.(true);
    setMapOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }

    if (showSuggestions && results.length > 0) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => Math.min(prev + 1, results.length - 1));
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex((prev) => Math.max(prev - 1, 0));
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        const chosen = results[activeIndex]?.name ?? results[0].name;
        selectSuggestion(chosen);
        return;
      }
    }

    if (event.key === "Enter" && !searching && value.trim()) {
      event.preventDefault();
      if (hasLocation && !confirmed && onConfirm) {
        handleConfirmClick();
      } else {
        void runSearchAddress(value);
      }
    }
  };

  return (
    <div ref={containerRef} className="space-y-2">
      <div>
        <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
          Dirección o barrio de entrega
        </label>

        <div className="relative">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />

          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(event) => {
              handleChange(event.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder="Calle, altura o barrio..."
            autoComplete="off"
            role="combobox"
            aria-expanded={showSuggestions}
            aria-controls="destination-suggestions"
            aria-autocomplete="list"
            aria-activedescendant={
              showSuggestions && results.length > 0
                ? `destination-option-${activeIndex}`
                : undefined
            }
            className={`${inputCls} h-10 pl-9 pr-9`}
          />

          {value && (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
              title="Limpiar dirección"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {showSuggestions && (
        <div
          id="destination-suggestions"
          role="listbox"
          className="overflow-hidden rounded-xl border border-white/10 bg-[#101925] shadow-xl"
        >
          {results.length > 0 ? (
            <>
              <div className="border-b border-white/[0.06] px-3 py-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">
                  Enter ubica directo · {results.length}
                </span>
              </div>

              {results.map((result, index) => {
                const active = index === activeIndex;
                const isBarrio = result.type === "BARRIO";

                return (
                  <button
                    id={`destination-option-${index}`}
                    key={`${result.type}-${result.id}`}
                    type="button"
                    role="option"
                    aria-selected={active}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectSuggestion(result.name)}
                    className={`flex w-full items-center gap-2.5 border-b border-white/[0.04] px-3 py-2 text-left last:border-0 ${
                      active ? "bg-cyan-500/10" : "hover:bg-white/[0.04]"
                    }`}
                  >
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        isBarrio
                          ? "bg-indigo-500/10 text-indigo-300"
                          : "bg-cyan-500/10 text-cyan-300"
                      }`}
                    >
                      {isBarrio ? <Building size={14} /> : <MapPin size={14} />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-zinc-100">
                        {result.name}
                      </p>
                      <p className="text-[10px] text-zinc-500">
                        {isBarrio ? "Barrio" : "Calle"}
                      </p>
                    </div>

                    <span className="text-[10px] text-zinc-500">Enter ↵</span>
                  </button>
                );
              })}
            </>
          ) : (
            <div className="flex items-start gap-2 px-3 py-2.5">
              <MapPin size={14} className="mt-0.5 shrink-0 text-amber-400" />
              <p className="text-[11px] text-zinc-400">
                Sin coincidencias locales. Presioná{" "}
                <span className="font-semibold text-zinc-200">Enter</span> para
                ubicar lo escrito.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Acción principal: buscar si no hay ubicación, o confirmar + ver mapa si ya se ubicó */}
      {!hasLocation ? (
        <button
          type="button"
          onClick={() => void runSearchAddress(value)}
          disabled={searching || !value.trim()}
          className="flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-cyan-400/30 bg-cyan-400/10 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {searching ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Buscando...
            </>
          ) : (
            <>
              <MapPin size={14} />
              Ubicar dirección
            </>
          )}
        </button>
      ) : (
        <div className="flex items-center gap-1.5">
          {onConfirm && (
            <button
              type="button"
              onClick={handleConfirmClick}
              className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition ${
                confirmed
                  ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                  : "border-emerald-400/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
              }`}
            >
              <Check size={14} />
              {confirmed ? "Confirmada" : "Confirmar"}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMapOpen((prev) => !prev)}
            className="flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.08]"
            title={mapOpen ? "Ocultar mapa" : "Ver y acomodar en mapa"}
          >
            {mapOpen ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{mapOpen ? "Ocultar" : "Mapa"}</span>
          </button>

          <button
            type="button"
            onClick={() => void runSearchAddress(value)}
            disabled={searching}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.08] disabled:opacity-50"
            title="Rebuscar dirección"
          >
            <LocateFixed size={14} />
          </button>
        </div>
      )}

      {hasLocation && (
        <p
          className={`flex items-center gap-1 text-[11px] ${
            confirmed ? "text-emerald-400" : "text-cyan-300"
          }`}
        >
          <MapPin size={12} className="shrink-0" />
          <span>
            {confirmed
              ? "Dirección confirmada para cotizar."
              : manualAdjusted
                ? "Punto acomodado. Confirmá para cotizar."
                : "Ubicada. Confirmá o abrí Mapa si necesitás acomodar."}
          </span>
        </p>
      )}

      {error && (
        <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-300">
          {error}
        </p>
      )}

      {hasLocation && mapOpen && (
        <DestinationMapPicker
          latitude={location.latitude}
          longitude={location.longitude}
          initialPosition={CDU_CENTER}
          selectedNodeId={selectedNodeId}
          onLocationChange={handleMapLocationChange}
          onNodeSelect={onNodeSelect}
        />
      )}
    </div>
  );
}