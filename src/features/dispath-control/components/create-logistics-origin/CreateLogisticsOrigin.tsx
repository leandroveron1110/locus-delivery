"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { EsriProvider } from "leaflet-geosearch";
import { useLiveQuery } from "dexie-react-hooks";
import { Search, Building2, Navigation, MapPin } from "lucide-react";

import { db } from "@/mini-back/infrastructure/dexie/db";

const LogisticsOriginMapPicker = dynamic(
  () => import("./LogisticsOriginMapPicker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[390px] items-center justify-center rounded-xl border border-white/10 bg-[#090d14] text-xs text-zinc-400">
        Cargando mapa...
      </div>
    ),
  },
);

export interface CreateLogisticsOriginPayload {
  deliveryCompanyId: string;
  businessId: string | null;
  name: string;
  phone: string | null;
  address: string;
  latitude: number;
  longitude: number;
  nodeId: string;
  defaultNotes: string | null;
  isActive: boolean;
}

interface Props {
  deliveryCompanyId: string;
  onSubmit: (data: CreateLogisticsOriginPayload) => Promise<void>;
  onCancel?: () => void;
}

// Concepción del Uruguay, Entre Ríos, Argentina
const CDU_CENTER: [number, number] = [-32.4825, -58.2372];

const CDU_BOUNDS = {
  minLat: -32.545,
  maxLat: -32.425,
  minLon: -58.32,
  maxLon: -58.175,
};

function isInsideCdu(lat: number, lon: number): boolean {
  return (
    lat >= CDU_BOUNDS.minLat &&
    lat <= CDU_BOUNDS.maxLat &&
    lon >= CDU_BOUNDS.minLon &&
    lon <= CDU_BOUNDS.maxLon
  );
}

export function CreateLogisticsOrigin({
  deliveryCompanyId,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [businessId, setBusinessId] = useState("");
  const [address, setAddress] = useState("");

  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const [nodeId, setNodeId] = useState<string | null>(null);
  const [selectedNodeName, setSelectedNodeName] = useState<string | null>(
    null,
  );

  const [defaultNotes, setDefaultNotes] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeNodes = useLiveQuery(
    async () => {
      const all = await db.logisticsNodes.toArray();
      return all.filter((node) => Boolean(node.isActive));
    },
    [],
    [],
  );

  const providerRef = useRef<EsriProvider | null>(null);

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

  const updateCoordinates = useCallback((lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);
    setError(null);
  }, []);

  const handleSearchAddress = async () => {
    const raw = address.trim();

    if (!raw) {
      setError("Escribí una dirección de Concepción del Uruguay.");
      return;
    }

    setError(null);
    setSearching(true);

    try {
      const clean = raw
        .replace(
          /concepción del uruguay|concepcion del uruguay|entre ríos|entre rios|argentina/gi,
          "",
        )
        .replace(/,\s*$/, "")
        .trim();

      const query = `${clean || raw}, Concepción del Uruguay, Entre Ríos, Argentina`;

      const results = await providerRef.current?.search({ query });

      const match = (results ?? []).find((item) => {
        const lat = Number(item.y);
        const lon = Number(item.x);

        return (
          Number.isFinite(lat) &&
          Number.isFinite(lon) &&
          isInsideCdu(lat, lon)
        );
      });

      if (!match) {
        setError(
          "No salió dentro de Concepción del Uruguay. Hacé clic en el mapa para marcarla.",
        );
        return;
      }

      updateCoordinates(Number(match.y), Number(match.x));
    } catch {
      setError(
        "Error al buscar con Esri. Podés marcar el punto directamente en el mapa.",
      );
    } finally {
      setSearching(false);
    }
  };

  const handleNodeSelect = useCallback(
    (id: string | null, selectedName: string | null) => {
      setNodeId(id);
      setSelectedNodeName(selectedName);
      setError(null);
    },
    [],
  );

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setError(null);

    if (!name.trim() || !address.trim()) {
      setError("Completá el nombre del negocio y la dirección.");
      return;
    }

    if (latitude === null || longitude === null) {
      setError("Buscá la dirección o hacé clic en el mapa para ubicarla.");
      return;
    }

    if (!nodeId) {
      setError("La ubicación no tiene un nodo logístico asignado.");
      return;
    }

    const payload: CreateLogisticsOriginPayload = {
      deliveryCompanyId,
      businessId: businessId.trim() || null,
      name: name.trim(),
      phone: phone.trim() || null,
      address: address.trim(),
      latitude,
      longitude,
      nodeId,
      defaultNotes: defaultNotes.trim() || null,
      isActive,
    };

    try {
      setLoading(true);
      await onSubmit(payload);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el negocio.",
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-white/10 bg-[#090d14] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 outline-none transition focus:border-cyan-400/80 focus:ring-2 focus:ring-cyan-400/15";

  const labelClass = "block text-xs font-medium text-zinc-300";

  return (
    <form onSubmit={handleSubmit} className="w-full text-zinc-100">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* IZQUIERDA: DATOS */}
        <div className="flex flex-col justify-between space-y-3 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400/90">
                <Building2 size={13} />
                <span>Datos del comercio</span>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-xs font-medium text-zinc-200 transition hover:bg-white/[0.06]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-3.5 w-3.5 rounded accent-cyan-400"
                />
                Activo
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label className={labelClass}>Nombre del negocio *</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej: Kone"
                  required
                  className={inputClass}
                />
              </div>

              <div className="space-y-1">
                <label className={labelClass}>Teléfono</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Ej: 3442 555123"
                  className={inputClass}
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <label className={labelClass}>
                  ID de negocio (opcional)
                </label>
                <input
                  value={businessId}
                  onChange={(e) => setBusinessId(e.target.value)}
                  placeholder="Ej: biz_12345"
                  className={inputClass}
                />
              </div>
            </div>

            {/* NODO LOGÍSTICO */}
            <div className="rounded-lg border border-white/10 bg-[#090d14] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MapPin size={15} className="text-cyan-400" />
                  <span className="text-xs font-semibold text-zinc-200">
                    Nodo logístico
                  </span>
                </div>

                {nodeId ? (
                  <span className="shrink-0 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400">
                    Asignado
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-300">
                    Sin nodeId
                  </span>
                )}
              </div>

              <select
                value={nodeId ?? ""}
                onChange={(e) => {
                  const nextId = e.target.value || null;
                  const found = activeNodes.find((n) => n.id === nextId) ?? null;
                  handleNodeSelect(found ? found.id : null, found ? found.name : null);
                }}
                className={inputClass}
              >
                <option value="">
                  {latitude === null
                    ? "-- Seleccionar nodo o ubicar en el mapa --"
                    : "-- Sin nodo asignado --"}
                </option>
                {activeNodes.map((node) => (
                  <option key={node.id} value={node.id}>
                    {node.code} · {node.name} ({node.id})
                  </option>
                ))}
              </select>

              {nodeId ? (
                <div className="space-y-0.5">
                  <p className="truncate text-xs font-semibold text-cyan-300">
                    {selectedNodeName ?? "Nodo seleccionado"}
                  </p>
                  <p className="truncate font-mono text-[10px] text-zinc-400">
                    nodeId: {nodeId}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-amber-400">
                  {latitude === null
                    ? "Ubicá el comercio en el mapa o elegí un nodo manualmente."
                    : "La coordenada no cayó en ningún polígono activo. Elegí el nodo en el selector o hacé clic sobre el polígono."}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className={labelClass}>
                Indicaciones para cadetes
              </label>
              <textarea
                value={defaultNotes}
                onChange={(e) => setDefaultNotes(e.target.value)}
                placeholder="Ej: Retirar por la puerta lateral..."
                rows={4}
                className={`${inputClass} resize-none`}
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
            >
              {error}
            </div>
          )}
        </div>

        {/* DERECHA: DIRECCIÓN + MAPA */}
        <div className="flex flex-col space-y-2.5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-400/90">
              <Navigation size={13} />
              <span>Concepción del Uruguay</span>
            </div>

            <span className="rounded bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-zinc-400 tabular-nums">
              {latitude !== null && longitude !== null
                ? `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
                : "Sin ubicar"}
            </span>
          </div>

          <div className="flex gap-2">
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleSearchAddress();
                }
              }}
              placeholder="Dirección (ej: Galarza 1250) *"
              required
              className={inputClass}
            />

            <button
              type="button"
              onClick={() => void handleSearchAddress()}
              disabled={searching || loading}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-400/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Search size={14} />
              {searching ? "Buscando..." : "Ubicar"}
            </button>
          </div>

          <LogisticsOriginMapPicker
            latitude={latitude}
            longitude={longitude}
            initialPosition={CDU_CENTER}
            selectedNodeId={nodeId}
            onLocationChange={updateCoordinates}
            onNodeSelect={handleNodeSelect}
          />
        </div>
      </div>

      {/* BOTONES */}
      <div className="mt-4 flex items-center justify-end gap-2.5 border-t border-white/10 pt-3">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/[0.08] disabled:opacity-50"
          >
            Cancelar
          </button>
        )}

        <button
          type="submit"
          disabled={loading || searching}
          className="rounded-lg bg-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Guardando..." : "Crear negocio"}
        </button>
      </div>
    </form>
  );
}