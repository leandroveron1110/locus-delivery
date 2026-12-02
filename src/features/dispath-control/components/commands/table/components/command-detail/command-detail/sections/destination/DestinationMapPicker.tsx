"use client";

import { useEffect, useMemo, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  MapContainer,
  TileLayer,
  Marker,
  Polygon,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";

import { useLiveQuery } from "dexie-react-hooks";

import { db } from "@/mini-back/infrastructure/dexie/db";
import type { LocalLogisticsNode } from "@/mini-back/infrastructure/dexie/schemas/local-logistics-nodes";

interface Props {
  latitude: number | null;
  longitude: number | null;
  initialPosition: [number, number];
  selectedNodeId: string | null;
  onLocationChange: (latitude: number, longitude: number) => void;
  onNodeSelect: (id: string | null, name: string | null) => void;
}

type Position = [number, number]; // [lng, lat]
type Ring = Position[];

const NODE_COLORS = [
  "#22d3ee",
  "#a78bfa",
  "#34d399",
  "#f59e0b",
  "#fb7185",
  "#60a5fa",
  "#a3e635",
  "#f97316",
  "#e879f9",
];

const BORDER_EPS_DEG = 1e-9;

const destinationPinIcon = L.divIcon({
  className: "destination-pin-icon",
  html: `<div style="width:18px;height:18px;border-radius:9999px;background:#ffffff;border:3px solid #061018;box-shadow:0 0 0 3px rgba(34,211,238,0.65),0 4px 10px rgba(0,0,0,0.5);cursor:grab;"></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

function getNodePositionsForLeaflet(
  node: LocalLogisticsNode,
): [number, number][][] {
  const rings = node.polygon?.coordinates;
  if (!Array.isArray(rings) || rings.length === 0) {
    return [];
  }

  return rings
    .filter((ring) => Array.isArray(ring) && ring.length >= 3)
    .map((ring) => ring.map(([lng, lat]) => [lat, lng] as [number, number]));
}

function isPointOnSegment(
  x: number,
  y: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  eps = BORDER_EPS_DEG,
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const px = x - x1;
  const py = y - y1;

  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return px * px + py * py <= eps * eps;
  }

  const cross = px * dy - py * dx;
  if (Math.abs(cross) > eps * Math.sqrt(lenSq)) {
    return false;
  }

  const dot = px * dx + py * dy;
  return (
    dot >= -eps * Math.sqrt(lenSq) && dot <= lenSq + eps * Math.sqrt(lenSq)
  );
}

function isPointInRing(
  latitude: number,
  longitude: number,
  ring: Ring,
): boolean {
  if (!Array.isArray(ring) || ring.length < 3) {
    return false;
  }

  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p1 = ring[j];
    const p2 = ring[i];
    if (!p1 || !p2) continue;

    const [x1, y1] = p1;
    const [x2, y2] = p2;

    if (isPointOnSegment(longitude, latitude, x1, y1, x2, y2)) {
      return true;
    }

    const intersects =
      y1 > latitude !== y2 > latitude &&
      longitude < ((x2 - x1) * (latitude - y1)) / (y2 - y1) + x1;

    if (intersects) {
      inside = !inside;
    }
  }

  return inside;
}

function isPointInGeoJsonPolygon(
  latitude: number,
  longitude: number,
  polygon: GeoJSON.Polygon | null | undefined,
): boolean {
  const rings = polygon?.coordinates as unknown as Ring[] | undefined;
  if (!Array.isArray(rings) || rings.length === 0 || !rings[0]?.length) {
    return false;
  }

  if (!isPointInRing(latitude, longitude, rings[0])) {
    return false;
  }

  for (let i = 1; i < rings.length; i++) {
    const hole = rings[i];
    if (Array.isArray(hole) && isPointInRing(latitude, longitude, hole)) {
      return false;
    }
  }

  return true;
}

function findMatchingNodesAtPosition(
  latitude: number,
  longitude: number,
  nodes: LocalLogisticsNode[],
): LocalLogisticsNode[] {
  return nodes.filter((node) =>
    isPointInGeoJsonPolygon(latitude, longitude, node.polygon),
  );
}

function MapClickHandler({
  onLocationChange,
}: {
  onLocationChange: Props["onLocationChange"];
}) {
  useMapEvents({
    click(event) {
      onLocationChange(event.latlng.lat, event.latlng.lng);
    },
  });

  return null;
}

function MapCenterOnSearch({
  latitude,
  longitude,
}: {
  latitude: number | null;
  longitude: number | null;
}) {
  const map = useMap();
  const prevCoords = useRef<string | null>(null);

  useEffect(() => {
    if (latitude === null || longitude === null) {
      return;
    }

    const key = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;
    if (prevCoords.current === key) {
      return;
    }

    prevCoords.current = key;
    const targetZoom = Math.max(map.getZoom(), 15);
    map.setView([latitude, longitude], targetZoom, { animate: true });
  }, [map, latitude, longitude]);

  return null;
}

export default function DestinationMapPicker({
  latitude,
  longitude,
  initialPosition,
  selectedNodeId,
  onLocationChange,
  onNodeSelect,
}: Props) {
  const hasPoint = latitude !== null && longitude !== null;

  const nodes = useLiveQuery(
    async () => {
      const allNodes = await db.logisticsNodes.toArray();
      return allNodes.filter((node) => Boolean(node.isActive));
    },
    [],
    [],
  );

  const nodeColors = useMemo(
    () =>
      new Map(
        nodes.map((node, index) => [
          node.id,
          NODE_COLORS[index % NODE_COLORS.length],
        ]),
      ),
    [nodes],
  );

  const matchingNodes = useMemo(() => {
    if (!hasPoint || nodes.length === 0) {
      return [];
    }
    return findMatchingNodesAtPosition(latitude, longitude, nodes);
  }, [hasPoint, latitude, longitude, nodes]);

  const lastCoordKeyRef = useRef<string | null>(null);
  const manualSelectionCoordKeyRef = useRef<string | null>(null);

  const currentCoordKey = hasPoint
    ? `${latitude.toFixed(7)},${longitude.toFixed(7)}`
    : null;

  useEffect(() => {
    if (!currentCoordKey || nodes.length === 0) {
      if (!currentCoordKey) {
        lastCoordKeyRef.current = null;
        manualSelectionCoordKeyRef.current = null;
      }
      return;
    }

    if (manualSelectionCoordKeyRef.current === currentCoordKey) {
      return;
    }

    const evalKey = `${currentCoordKey}::${nodes.map((n) => n.id).join("|")}`;
    if (lastCoordKeyRef.current === evalKey) {
      return;
    }

    lastCoordKeyRef.current = evalKey;

    const firstMatch = matchingNodes[0] ?? null;
    if (firstMatch) {
      onNodeSelect(firstMatch.id, firstMatch.name);
    } else {
      onNodeSelect(null, null);
    }
  }, [currentCoordKey, nodes, matchingNodes, onNodeSelect]);

  const handleManualNodePick = (node: LocalLogisticsNode) => {
    if (currentCoordKey) {
      manualSelectionCoordKeyRef.current = currentCoordKey;
    }
    onNodeSelect(node.id, node.name);
  };

  const handlePositionUpdate = (lat: number, lng: number) => {
    manualSelectionCoordKeyRef.current = null;
    lastCoordKeyRef.current = null;
    onLocationChange(lat, lng);
  };

  const activeNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId],
  );

  const orderedNodes = useMemo(() => {
    const unselected = nodes.filter((n) => n.id !== selectedNodeId);
    const selected = nodes.filter((n) => n.id === selectedNodeId);
    return [...unselected, ...selected];
  }, [nodes, selectedNodeId]);

  return (
    <div className="relative h-[390px] w-full overflow-hidden rounded-xl border border-white/10 bg-[#090d14] shadow-inner">
      <MapContainer
        center={hasPoint ? [latitude, longitude] : initialPosition}
        zoom={14}
        scrollWheelZoom
        className="z-0 h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClickHandler onLocationChange={handlePositionUpdate} />
        <MapCenterOnSearch latitude={latitude} longitude={longitude} />

        {orderedNodes.map((node) => {
          const selected = node.id === selectedNodeId;
          const color = nodeColors.get(node.id) ?? "#22d3ee";
          const positions = getNodePositionsForLeaflet(node);

          if (!positions.length) {
            return null;
          }

          return (
            <Polygon
              key={node.id}
              positions={positions}
              pathOptions={{
                color: selected ? "#ffffff" : color,
                weight: selected ? 4 : 2,
                opacity: 1,
                fillColor: color,
                fillOpacity: selected ? 0.36 : 0.16,
              }}
              eventHandlers={{
                click: (event) => {
                  if (event.originalEvent) {
                    event.originalEvent.stopPropagation();
                  }
                  handleManualNodePick(node);
                },
              }}
            >
              <Tooltip sticky>
                <div className="text-xs">
                  <div>
                    <strong>{node.code}</strong> · {node.name}
                  </div>
                  <div className="font-mono text-[10px] opacity-80">
                    nodeId: {node.id}
                  </div>
                  <div className="text-[10px] opacity-70">
                    Clic para seleccionar este nodo
                  </div>
                </div>
              </Tooltip>
            </Polygon>
          );
        })}

        {hasPoint && (
          <Marker
            position={[latitude, longitude]}
            icon={destinationPinIcon}
            draggable
            eventHandlers={{
              dragend(event) {
                const marker = event.target as L.Marker;
                const pos = marker.getLatLng();
                handlePositionUpdate(pos.lat, pos.lng);
              },
            }}
          >
            <Tooltip direction="top" offset={[0, -10]}>
              Arrastrá para acomodar el punto
            </Tooltip>
          </Marker>
        )}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] max-w-[92%] rounded-lg border border-white/10 bg-[#0b1018]/95 px-3 py-2 text-[11px] text-zinc-300 shadow-lg backdrop-blur-sm">
        {hasPoint ? (
          <div className="space-y-0.5">
            <p className="font-mono text-[10px] text-zinc-400">
              {latitude.toFixed(6)}, {longitude.toFixed(6)} · Arrastrá o hacé
              clic para acomodar
            </p>
            {activeNode ? (
              <>
                <p className="font-semibold text-cyan-300">
                  Nodo: {activeNode.name} ({activeNode.code})
                </p>
                <p className="font-mono text-[10px] text-zinc-400">
                  nodeId: {activeNode.id}
                </p>
                {matchingNodes.length > 1 && (
                  <p className="text-[10px] text-amber-300">
                    {matchingNodes.length} nodos coinciden en este punto. Podés
                    cambiarlo haciendo clic en otro polígono.
                  </p>
                )}
              </>
            ) : (
              <p className="text-amber-300">
                Ubicación fuera de polígonos activos. Hacé clic sobre un
                polígono para asignar el nodo.
              </p>
            )}
          </div>
        ) : (
          <p>
            Buscá una dirección o hacé clic en el mapa para marcar el destino.
          </p>
        )}
      </div>

      {nodes.length === 0 && (
        <div className="absolute right-2.5 top-2.5 z-[400] rounded-lg border border-amber-500/20 bg-[#0b1018]/95 px-3 py-2 text-[11px] text-amber-300 shadow-lg">
          No hay nodos activos guardados en Dexie (`logisticsNodes`).
        </div>
      )}
    </div>
  );
}