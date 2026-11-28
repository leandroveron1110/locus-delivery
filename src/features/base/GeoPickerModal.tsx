"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { MapPin, Search, Check, X, AlertCircle } from "lucide-react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { EsriProvider } from "leaflet-geosearch";

const defaultIcon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface GeoPickerModalProps {
  isOpen: boolean;
  title?: string;
  onClose: () => void;
  initialAddress: string;
  initialLat?: number | null;
  initialLng?: number | null;
  onSave: (lat: number, lng: number, address: string) => Promise<void> | void;
}

function MapClickHandler({
  position,
  setPosition,
}: {
  position: { lat: number; lng: number } | null;
  setPosition: (pos: { lat: number; lng: number }) => void;
}) {
  useMapEvents({
    click(e) {
      setPosition({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  return position === null ? null : (
    <Marker position={[position.lat, position.lng]} icon={defaultIcon} />
  );
}

function MapRecenter({
  center,
  triggerKey,
}: {
  center: { lat: number; lng: number };
  triggerKey: number;
}) {
  const map = useMapEvents({});
  const lastKeyRef = useRef(triggerKey);

  useEffect(() => {
    if (lastKeyRef.current !== triggerKey) {
      lastKeyRef.current = triggerKey;
      map.setView([center.lat, center.lng], 16, { animate: true });
    }
  }, [center, triggerKey, map]);

  return null;
}

const esriProvider = new EsriProvider();

export function GeoPickerModal({
  isOpen,
  title = "Fijar Ubicación en Mapa",
  onClose,
  initialAddress,
  initialLat,
  initialLng,
  onSave,
}: GeoPickerModalProps) {
  const [mounted, setMounted] = useState(false);
  const [addressQuery, setAddressQuery] = useState(initialAddress);
  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [recenterKey, setRecenterKey] = useState(0);

  const defaultCenter = { lat: -32.4823, lng: -58.2372 };

  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    initialLat != null && initialLng != null
      ? { lat: initialLat, lng: initialLng }
      : null,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setAddressQuery(initialAddress || "");
      setNotice(null);
      if (initialLat != null && initialLng != null) {
        setCoords({ lat: initialLat, lng: initialLng });
      } else {
        setCoords(null);
      }
      setRecenterKey((k) => k + 1);
    }
  }, [isOpen, initialAddress, initialLat, initialLng]);

  if (!isOpen || !mounted) return null;

  const handleSearchCoords = async () => {
    if (!addressQuery.trim()) return;
    setIsSearching(true);
    setNotice(null);

    try {
      const queryWithContext = `${addressQuery}, Concepción del Uruguay, Entre Ríos, Argentina`;
      const results = await esriProvider.search({ query: queryWithContext });

      if (results && results.length > 0) {
        setCoords({ lat: results[0].y, lng: results[0].x });
        setRecenterKey((k) => k + 1);
        return;
      }

      const streetOnly = addressQuery.replace(/\d+/g, "").trim();
      if (streetOnly.length > 2) {
        const fallbackResults = await esriProvider.search({
          query: `${streetOnly}, Concepción del Uruguay, Entre Ríos, Argentina`,
        });
        if (fallbackResults && fallbackResults.length > 0) {
          setCoords({ lat: fallbackResults[0].y, lng: fallbackResults[0].x });
          setRecenterKey((k) => k + 1);
          setNotice(
            "No se encontró la altura exacta; se centró en la calle. Ajustá el pin con un clic.",
          );
          return;
        }
      }

      setNotice(
        "Esri no encontró la dirección. Hacé clic directamente en el mapa para marcar el punto.",
      );
    } catch (err) {
      console.error("Error en EsriProvider:", err);
      setNotice("Error al consultar el buscador. Marcá el punto a mano en el mapa.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirmSave = async () => {
    if (!coords) return;
    setIsSaving(true);
    try {
      await onSave(coords.lat, coords.lng, addressQuery.trim());
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const currentCenter = coords || defaultCenter;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/60 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <MapPin className="text-amber-400" size={18} />
            <h3 className="text-sm font-bold text-white">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3.5 p-5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Dirección a buscar / corregir
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={addressQuery}
                onChange={(e) => setAddressQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleSearchCoords();
                  }
                }}
                placeholder="Ej: Galarza 750"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleSearchCoords()}
                disabled={isSearching}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300 disabled:opacity-50"
              >
                <Search size={13} />
                <span>{isSearching ? "Buscando..." : "Buscar"}</span>
              </button>
            </div>
          </div>

          {notice && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              <AlertCircle size={14} className="shrink-0 text-amber-400" />
              <span>{notice}</span>
            </div>
          )}

          <div className="relative z-0 h-72 w-full overflow-hidden rounded-xl border border-slate-700">
            <MapContainer
              center={[currentCenter.lat, currentCenter.lng]}
              zoom={16}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapRecenter center={currentCenter} triggerKey={recenterKey} />
              <MapClickHandler position={coords} setPosition={setCoords} />
            </MapContainer>

            <div className="pointer-events-none absolute bottom-2 left-2 right-2 z-[400] rounded-lg bg-slate-950/85 px-3 py-1.5 text-center text-[11px] font-medium text-slate-200 backdrop-blur-xs">
              Hacé clic en el mapa para fijar o corregir la posición exacta del pin.
            </div>
          </div>

          {coords ? (
            <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <span className="flex items-center gap-1.5 font-semibold">
                <Check size={14} /> Coordenadas listas:
              </span>
              <span className="font-mono text-[11px]">
                {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
              </span>
            </div>
          ) : (
            <p className="rounded-lg border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs text-slate-400">
              Buscá la dirección o hacé clic en el mapa para marcar el punto.
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-800 bg-slate-950/50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirmSave()}
            disabled={!coords || isSaving}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {isSaving ? "Guardando..." : "Confirmar Ubicación"}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}