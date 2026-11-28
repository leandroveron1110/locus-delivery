"use client";

import dynamic from "next/dynamic";
import { useMemo } from "react";
import { DeliveryCommandListItem } from "../../types";

const MapContainer = dynamic(
  () => import("react-leaflet").then((mod) => mod.MapContainer),
  { ssr: false },
);

const TileLayer = dynamic(
  () => import("react-leaflet").then((mod) => mod.TileLayer),
  { ssr: false },
);

const CircleMarker = dynamic(
  () => import("react-leaflet").then((mod) => mod.CircleMarker),
  { ssr: false },
);

const Tooltip = dynamic(
  () => import("react-leaflet").then((mod) => mod.Tooltip),
  { ssr: false },
);

interface Props {
  items: DeliveryCommandListItem[];
}

export function DeliveryCommandMap({ items }: Props) {
  const command = items[0];

  const stops = useMemo(() => {
    const unique = new Map<string, DeliveryCommandListItem>();

    for (const item of items) {
      if (item.stopId && !unique.has(item.stopId)) {
        unique.set(item.stopId, item);
      }
    }

    return Array.from(unique.values());
  }, [items]);

  const origin = command?.origin;

  const destinations = stops.filter((stop) => {
    const latitude = stop.destination?.latitude;
    const longitude = stop.destination?.longitude;

    return (
      latitude !== null &&
      latitude !== undefined &&
      longitude !== null &&
      longitude !== undefined &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  });

  const center: [number, number] =
    origin &&
    Number.isFinite(origin.latitude) &&
    Number.isFinite(origin.longitude)
      ? [origin.latitude, origin.longitude]
      : destinations.length > 0
        ? [
            destinations[0].destination!.latitude!,
            destinations[0].destination!.longitude!,
          ]
        : [-32.4825, -58.2372];

  const validOrigin =
    origin &&
    Number.isFinite(origin.latitude) &&
    Number.isFinite(origin.longitude) &&
    origin.latitude >= -90 &&
    origin.latitude <= 90 &&
    origin.longitude >= -180 &&
    origin.longitude <= 180;

  return (
    <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-[#0b111b]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2">
        <div>
          <h3 className="text-xs font-semibold text-zinc-200">
            Ubicación del comando
          </h3>
          <p className="text-[10px] text-zinc-500">
            {origin?.nodeName
              ? `Nodo: ${origin.nodeName} (${origin.nodeCode})`
              : "Origen y destinos registrados"}
          </p>
        </div>

        <div className="flex items-center gap-3 text-[10px] text-zinc-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" />
            Origen
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Destino
          </span>
        </div>
      </div>

      <div className="h-[340px] w-full">
        <MapContainer
          key={command?.commandId ?? "empty"}
          center={center}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {validOrigin && (
            <CircleMarker
              center={[origin.latitude, origin.longitude]}
              radius={11}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#0891b2",
                fillOpacity: 1,
                weight: 2,
              }}
            >
              <Tooltip>
                <div>
                  <strong>Origen</strong>
                  <p>{origin.name}</p>
                  <p>{origin.address}</p>
                  {origin.nodeName && (
                    <p className="text-[11px] opacity-80">
                      Nodo: {origin.nodeName} ({origin.nodeCode})
                    </p>
                  )}
                </div>
              </Tooltip>
            </CircleMarker>
          )}

          {destinations.map((stop, index) => (
            <CircleMarker
              key={stop.stopId}
              center={[
                stop.destination!.latitude!,
                stop.destination!.longitude!,
              ]}
              radius={8}
              pathOptions={{
                color: "#ffffff",
                fillColor: "#10b981",
                fillOpacity: 0.95,
                weight: 2,
              }}
            >
              <Tooltip>
                <div>
                  <strong>Destino {index + 1}</strong>
                  <p>{stop.destination?.address}</p>
                </div>
              </Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {destinations.length < stops.length && (
        <div className="border-t border-white/[0.06] px-3 py-2 text-[10px] text-amber-300">
          {stops.length - destinations.length} destino(s) sin coordenadas.
          Se muestran en la lista, pero no en el mapa.
        </div>
      )}

      {!validOrigin && destinations.length === 0 && (
        <div className="border-t border-white/[0.06] px-3 py-2 text-[10px] text-zinc-500">
          No hay coordenadas disponibles para mostrar este comando.
        </div>
      )}
    </div>
  );
}
