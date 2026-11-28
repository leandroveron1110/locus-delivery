
"use client";

import { useMemo } from "react";
import dynamic from "next/dynamic";
import { DeliveryCommandListItem } from "../types";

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

interface OriginLocation {
  key: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  commandCount: number;
  pendingCount: number;
}

interface Props {
  items: DeliveryCommandListItem[];
}

function getOriginKey(origin: DeliveryCommandListItem["origin"]) {
  return `${origin.latitude.toFixed(6)}:${origin.longitude.toFixed(6)}`;
}

export function DeliveryOriginsMap({ items }: Props) {
  const { origins, totalPendingCommands } = useMemo(() => {
    const groups = new Map<
      string,
      {
        origin: DeliveryCommandListItem["origin"];
        commands: Map<string, DeliveryCommandListItem["logisticsStatus"]>;
      }
    >();

    const pendingCommandIds = new Set<string>();

    for (const item of items) {
      const origin = item.origin;

      if (
        !Number.isFinite(origin.latitude) ||
        !Number.isFinite(origin.longitude) ||
        origin.latitude < -90 ||
        origin.latitude > 90 ||
        origin.longitude < -180 ||
        origin.longitude > 180
      ) {
        continue;
      }

      const key = getOriginKey(origin);

      if (!groups.has(key)) {
        groups.set(key, {
          origin,
          commands: new Map(),
        });
      }

      const group = groups.get(key)!;

      // Una misma orden puede aparecer en varias filas
      // porque tiene varios stops. La contamos una sola vez.
      group.commands.set(item.commandId, item.logisticsStatus);

      if (item.logisticsStatus === "PENDING") {
        pendingCommandIds.add(item.commandId);
      }
    }

    const result: OriginLocation[] = [];

    for (const [key, group] of groups) {
      const commands = Array.from(group.commands.values());

      result.push({
        key,
        name: group.origin.name,
        address: group.origin.address,
        latitude: group.origin.latitude,
        longitude: group.origin.longitude,
        commandCount: commands.length,
        pendingCount: commands.filter(
          (status) => status === "PENDING",
        ).length,
      });
    }

    return {
      origins: result,
      totalPendingCommands: pendingCommandIds.size,
    };
  }, [items]);

  const mapCenter: [number, number] = origins.length
    ? [origins[0].latitude, origins[0].longitude]
    : [-32.4825, -58.2372];

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#0d131d]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2">
        <div>
          <h2 className="text-xs font-semibold text-zinc-200">
            Mapa de recepción
          </h2>
          <p className="text-[10px] text-zinc-500">
            Ubicaciones con pedidos pendientes de decisión
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] text-zinc-400">
            {origins.length} ubicaciones
          </span>

          <span className="rounded-md border border-red-500/20 bg-red-500/10 px-2 py-1 text-[10px] font-medium text-red-300">
            {totalPendingCommands} por decidir
          </span>
        </div>
      </div>

      <div className="h-[calc(100vh-340px)] min-h-[520px] w-full">
        <MapContainer
          key={mapCenter.join(":")}
          center={mapCenter}
          zoom={13}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {origins.map((origin) => {
            const requiresAttention = origin.pendingCount > 0;

            return (
              <CircleMarker
                key={origin.key}
                center={[origin.latitude, origin.longitude]}
                radius={requiresAttention ? 11 : 7}
                pathOptions={{
                  color: "#ffffff",
                  fillColor: requiresAttention ? "#ef4444" : "#0891b2",
                  fillOpacity: 0.95,
                  weight: 2,
                }}
              >
                <Tooltip>
                  <div className="min-w-[150px]">
                    <strong>{origin.name}</strong>
                    <p>{origin.address}</p>
                    <hr />
                    <p>
                      Comandos: {origin.commandCount}
                    </p>
                    <p>
                      Pendientes de decisión: {origin.pendingCount}
                    </p>
                  </div>
                </Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
}
