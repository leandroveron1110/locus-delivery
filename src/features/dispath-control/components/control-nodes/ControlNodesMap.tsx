"use client";

import { useEffect, useMemo, useState } from "react";
import "leaflet/dist/leaflet.css";

import {
  MapContainer,
  TileLayer,
  Polygon,
  Tooltip,
  CircleMarker,
} from "react-leaflet";

import { useLiveQuery } from "dexie-react-hooks";

import { db } from "@/mini-back/infrastructure/dexie/db";

import type { LocalLogisticsNode } from "@/mini-back/infrastructure/dexie/schemas/local-logistics-nodes";

import {
  getControlNodesSnapshot,
  type ControlNodesSnapshot,
  type ControlCommandSnapshot,
  type ControlNodeMetrics,
} from "../../../../mini-back/infrastructure/network/control-node/control-nodes.api";

// ============================================================
// PROPS
// ============================================================

interface Props {
  initialPosition: [number, number];
  deliveryCompanyId: string;
  selectedNodeId?: string | null;
  onNodeClick?: (node: LocalLogisticsNode) => void;
}

// ============================================================
// TYPES
// ============================================================

interface CommandOriginGroup {
  key: string;
  latitude: number;
  longitude: number;
  commands: ControlCommandSnapshot[];
  unassigned: boolean;
}

type Position = [number, number];

// ============================================================
// CONSTANTS
// ============================================================

const EMPTY_METRICS: ControlNodeMetrics = {
  commandsCount: 0,
  totalStopsCount: 0,
  pendingStopsCount: 0,
  assignedStopsCount: 0,
  acceptedStopsCount: 0,
  pickedUpStopsCount: 0,
};

// ============================================================
// GEOJSON -> LEAFLET
// ============================================================

function getNodePositions(node: LocalLogisticsNode): [number, number][][] {
  const rings = node.polygon?.coordinates;

  if (!Array.isArray(rings) || rings.length === 0) {
    return [];
  }

  return rings
    .filter((ring) => Array.isArray(ring) && ring.length >= 3)
    .map((ring) => ring.map(([lng, lat]) => [lat, lng] as [number, number]));
}

// ============================================================
// NODE LOAD COLOR
//
// Es una escala relativa entre los nodos del snapshot.
// No representa saturación operativa real.
// ============================================================

function getNodeLoadColor(
  pendingStops: number,
  maxPendingStops: number,
): string {
  if (pendingStops === 0 || maxPendingStops === 0) {
    return "#64748b";
  }

  const ratio = pendingStops / maxPendingStops;

  // Menor carga relativa.
  if (ratio <= 0.33) {
    return "#22c55e";
  }

  // Carga relativa intermedia.
  if (ratio <= 0.66) {
    return "#eab308";
  }

  // Mayor carga relativa.
  return "#ef4444";
}

// ============================================================
// COMMAND ORIGIN GROUPING
//
// Evita dibujar varios marcadores exactamente superpuestos
// cuando diferentes Commands tienen el mismo origen.
// ============================================================

function groupCommandsByOrigin(
  commands: ControlCommandSnapshot[],
  unassigned = false,
): CommandOriginGroup[] {
  const groups = new Map<string, CommandOriginGroup>();

  for (const command of commands) {
    const { latitude, longitude } = command.origin;

    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      continue;
    }

    const key = `${latitude.toFixed(6)},${longitude.toFixed(6)}`;

    const existing = groups.get(key);

    if (existing) {
      existing.commands.push(command);
      continue;
    }

    groups.set(key, {
      key,
      latitude,
      longitude,
      commands: [command],
      unassigned,
    });
  }

  return Array.from(groups.values());
}

// ============================================================
// COMPONENT
// ============================================================

export default function ControlNodesMap({
  initialPosition,
  selectedNodeId = null,
  onNodeClick,
  deliveryCompanyId,
}: Props) {
  // ----------------------------------------------------------
  // LOCAL NODES
  // ----------------------------------------------------------

  const localNodes = useLiveQuery(async () => {
    const allNodes = await db.logisticsNodes.toArray();

    return allNodes.filter((node) => node.isActive);
  }, []);

  const nodes = localNodes ?? [];

  // ----------------------------------------------------------
  // SERVER SNAPSHOT
  // ----------------------------------------------------------

  const [snapshot, setSnapshot] = useState<ControlNodesSnapshot | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSnapshot() {
      try {
        setLoading(true);
        setError(null);

        const result = await getControlNodesSnapshot(deliveryCompanyId);

        if (active) {
          setSnapshot(result);
        }
      } catch (err) {
        console.error("[ControlNodesMap] Error loading snapshot:", err);

        if (active) {
          setError("No se pudo obtener la información logística.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadSnapshot();

    return () => {
      active = false;
    };
  }, []);

  // ----------------------------------------------------------
  // NODE METRICS
  // ----------------------------------------------------------

  const nodeMetrics = useMemo(() => {
    const metrics = new Map<string, ControlNodeMetrics>();

    for (const node of snapshot?.nodes ?? []) {
      metrics.set(node.id, node.metrics);
    }

    return metrics;
  }, [snapshot]);

  const maxPendingStops = useMemo(() => {
    return Math.max(
      0,
      ...(snapshot?.nodes ?? []).map((node) => node.metrics.pendingStopsCount),
    );
  }, [snapshot]);

  // ----------------------------------------------------------
  // COMMAND ORIGINS
  // ----------------------------------------------------------

  const originGroups = useMemo(() => {
    if (!snapshot) {
      return [];
    }

    const assignedNodeCommands = groupCommandsByOrigin(snapshot.commands);

    const unassignedNodeCommands = groupCommandsByOrigin(
      snapshot.unassignedCommands,
      true,
    );

    return [...assignedNodeCommands, ...unassignedNodeCommands];
  }, [snapshot]);

  // ----------------------------------------------------------
  // NODE ORDER
  //
  // El nodo seleccionado queda por encima de los demás.
  // ----------------------------------------------------------

  const orderedNodes = useMemo(() => {
    const unselected = nodes.filter((node) => node.id !== selectedNodeId);

    const selected = nodes.filter((node) => node.id === selectedNodeId);

    return [...unselected, ...selected];
  }, [nodes, selectedNodeId]);

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------

  return (
    <div className="relative h-full min-h-[550px] w-full overflow-hidden rounded-xl border border-white/10 bg-[#090d14]">
      <MapContainer
        center={initialPosition}
        zoom={13}
        scrollWheelZoom
        className="z-0 h-full min-h-[550px] w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* ================================================== */}
        {/* NODE POLYGONS */}
        {/* ================================================== */}

        {orderedNodes.map((node) => {
          const selected = node.id === selectedNodeId;

          const metrics = nodeMetrics.get(node.id) ?? EMPTY_METRICS;

          const color = getNodeLoadColor(
            metrics.pendingStopsCount,
            maxPendingStops,
          );

          const positions = getNodePositions(node);

          if (positions.length === 0) {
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
                fillOpacity: selected ? 0.38 : 0.2,
              }}
              eventHandlers={{
                click: () => onNodeClick?.(node),
              }}
            >
              <Tooltip sticky>
                <div className="min-w-[180px] space-y-2 text-xs">
                  <div>
                    <div className="font-semibold">{node.name}</div>

                    <div className="text-[10px] opacity-70">
                      {node.code} · {node.id}
                    </div>
                  </div>

                  <div className="border-t border-gray-300/30 pt-2 space-y-1">
                    <div className="flex justify-between gap-4">
                      <span>Solicitudes</span>
                      <strong>{metrics.commandsCount}</strong>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span>Total de entregas</span>
                      <strong>{metrics.totalStopsCount}</strong>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span>Pendientes</span>
                      <strong>{metrics.pendingStopsCount}</strong>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span>Asignadas</span>
                      <strong>{metrics.assignedStopsCount}</strong>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span>Aceptadas</span>
                      <strong>{metrics.acceptedStopsCount}</strong>
                    </div>

                    <div className="flex justify-between gap-4">
                      <span>Retiradas</span>
                      <strong>{metrics.pickedUpStopsCount}</strong>
                    </div>
                  </div>
                </div>
              </Tooltip>
            </Polygon>
          );
        })}

        {/* ================================================== */}
        {/* COMMAND ORIGIN MARKERS */}
        {/* ================================================== */}

        {originGroups.map((group) => {
          const count = group.commands.length;

          const color = group.unassigned ? "#a78bfa" : "#38bdf8";

          return (
            <CircleMarker
              key={`${group.unassigned ? "unassigned" : "assigned"}-${group.key}`}
              center={[group.latitude, group.longitude]}
              radius={count > 1 ? 10 : 7}
              pathOptions={{
                color: "#ffffff",
                weight: 2,
                fillColor: color,
                fillOpacity: 1,
              }}
            >
              <Tooltip>
                <div className="min-w-[190px] space-y-2 text-xs">
                  {(() => {
                    const metrics = group.commands.reduce(
                      (acc, command) => ({
                        commands: acc.commands + 1,
                        total: acc.total + command.metrics.totalStopsCount,
                        pending:
                          acc.pending + command.metrics.pendingStopsCount,
                        assigned:
                          acc.assigned + command.metrics.assignedStopsCount,
                        accepted:
                          acc.accepted + command.metrics.acceptedStopsCount,
                        pickedUp:
                          acc.pickedUp + command.metrics.pickedUpStopsCount,
                      }),
                      {
                        commands: 0,
                        total: 0,
                        pending: 0,
                        assigned: 0,
                        accepted: 0,
                        pickedUp: 0,
                      },
                    );

                    const businessName =
                      group.commands[0]?.origin.name ?? "Origen sin nombre";

                    const businessAddress =
                      group.commands[0]?.origin.address ?? "Sin dirección";

                    return (
                      <>
                        <div>
                          <div className="font-semibold text-sm">
                            {businessName}
                          </div>

                          <div className="text-[10px] opacity-70">
                            {businessAddress}
                          </div>

                          {group.unassigned && (
                            <div className="mt-1 text-violet-500 font-semibold">
                              Sin nodo asignado
                            </div>
                          )}
                        </div>

                        <div className="border-t border-gray-300/30 pt-2 space-y-1">
                          <div className="flex justify-between gap-4">
                            <span>Solicitudes</span>
                            <strong>{metrics.commands}</strong>
                          </div>

                          <div className="flex justify-between gap-4">
                            <span>Total de entregas</span>
                            <strong>{metrics.total}</strong>
                          </div>
                        </div>

                        <div className="border-t border-gray-300/30 pt-2 space-y-1">
                          <div className="flex justify-between gap-4">
                            <span>Pendientes</span>
                            <strong>{metrics.pending}</strong>
                          </div>

                          <div className="flex justify-between gap-4">
                            <span>Asignadas</span>
                            <strong>{metrics.assigned}</strong>
                          </div>

                          <div className="flex justify-between gap-4">
                            <span>Aceptadas</span>
                            <strong>{metrics.accepted}</strong>
                          </div>

                          <div className="flex justify-between gap-4">
                            <span>Retiradas</span>
                            <strong>{metrics.pickedUp}</strong>
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>

      {/* ====================================================== */}
      {/* MAP STATUS */}
      {/* ====================================================== */}

      <div className="absolute left-3 top-3 z-[400] rounded-lg border border-white/10 bg-[#0b1018]/95 px-3 py-2 text-xs text-zinc-300 shadow-lg backdrop-blur-sm">
        <div className="font-semibold">Control de nodos</div>

        <div className="text-zinc-500">{nodes.length} nodos activos</div>

        {snapshot && (
          <div className="mt-1 text-zinc-500">
            {snapshot.commands.length + snapshot.unassignedCommands.length}{" "}
            solicitudes activas
          </div>
        )}

        {snapshot && (
          <div className="text-[10px] text-zinc-600">
            Actualizado:{" "}
            {new Date(snapshot.generatedAt).toLocaleTimeString("es-AR", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </div>
        )}
      </div>

      {/* ====================================================== */}
      {/* LEGEND */}
      {/* ====================================================== */}

      <div className="absolute bottom-3 left-3 z-[400] rounded-lg border border-white/10 bg-[#0b1018]/95 px-3 py-2 text-[10px] text-zinc-300 shadow-lg backdrop-blur-sm">
        <div className="mb-2 font-semibold">Carga relativa</div>

        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-500" />
            Sin pendientes
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-green-500" />
            Menor carga
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-yellow-500" />
            Carga intermedia
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
            Mayor carga
          </div>
        </div>

        <div className="mt-2 border-t border-white/10 pt-2 space-y-1">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
            Origen con nodo
          </div>

          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-400" />
            Origen sin nodo
          </div>
        </div>
      </div>

      {/* ====================================================== */}
      {/* LOADING / ERROR */}
      {/* ====================================================== */}

      {loading && (
        <div className="absolute right-3 top-3 z-[400] rounded-lg border border-white/10 bg-[#0b1018]/95 px-3 py-2 text-xs text-zinc-300">
          Cargando información logística...
        </div>
      )}

      {error && (
        <div className="absolute right-3 top-3 z-[400] rounded-lg border border-red-500/20 bg-[#0b1018]/95 px-3 py-2 text-xs text-red-300">
          {error}
        </div>
      )}

      {localNodes === undefined && (
        <div className="absolute bottom-3 right-3 z-[400] rounded-lg border border-white/10 bg-[#0b1018]/95 px-3 py-2 text-xs text-zinc-400">
          Cargando nodos locales...
        </div>
      )}

      {localNodes !== undefined && nodes.length === 0 && (
        <div className="absolute right-3 bottom-3 z-[400] rounded-lg border border-amber-500/20 bg-[#0b1018]/95 px-3 py-2 text-xs text-amber-300">
          No hay nodos activos en Dexie.
        </div>
      )}
    </div>
  );
}
