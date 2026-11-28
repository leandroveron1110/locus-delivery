"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { MapContainer, TileLayer, Polygon, Tooltip } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@geoman-io/leaflet-geoman-free";
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css";
import dynamic from "next/dynamic";
import { Pentagon, Info, X, Pencil } from "lucide-react";
import {
  CreateLogisticsNodeDto,
  DrawnFeature,
  EditorMode,
  LogisticsNode,
  UpdateLogisticsNodeDto,
} from "../types/logistics-node";
import { NodePolygon } from "./NodePolygon";
import { MapControls } from "./MapControls";

const CreateNodeForm = dynamic(
  () => import("./CreateNodeForm").then((c) => c.CreateNodeForm),
  { ssr: false }
);

const EditNodeForm = dynamic(
  () => import("./EditNodeForm").then((e) => e.EditNodeForm),
  { ssr: false }
);

// @ts-expect-error - _getIconUrl is private in Leaflet types
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.3/dist/images/marker-shadow.png",
});

interface LogisticsNodeMapProps {
  nodes: LogisticsNode[] | undefined;
  onNodeCreated: (payload: CreateLogisticsNodeDto) => Promise<void> | void;
  onNodeEdited: (id: string, payload: UpdateLogisticsNodeDto) => Promise<void> | void;
  onNodeDeleted: (id: string) => Promise<void> | void;
  isLoading: boolean;
}

const initialCenter: [number, number] = [-32.483, -58.233];

export const LogisticsNodeMap = ({
  nodes = [],
  onNodeCreated,
  onNodeEdited,
  onNodeDeleted,
  isLoading,
}: LogisticsNodeMapProps) => {
  const [drawnFeature, setDrawnFeature] = useState<DrawnFeature | null>(null);
  const [editingNode, setEditingNode] = useState<LogisticsNode | null>(null);
  const [editedPolygon, setEditedPolygon] = useState<GeoJSON.Polygon | null>(
    null
  );

  const mode: EditorMode = editingNode ? "edit" : drawnFeature ? "create" : null;

  const handleCancel = useCallback(() => {
    setDrawnFeature(null);
    setEditingNode(null);
    setEditedPolygon(null);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mode && !isLoading) {
        handleCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mode, isLoading, handleCancel]);

  const handleNodeDblClick = useCallback(
    (node: LogisticsNode) => {
      if (mode === "create" || isLoading) return;
      setDrawnFeature(null);
      setEditingNode(node);
      setEditedPolygon(node.polygon);
    },
    [mode, isLoading]
  );

  const handlePolygonEdited = useCallback(
    (nodeId: string, polygon: GeoJSON.Polygon) => {
      setEditedPolygon((prev) => {
        if (!editingNode || editingNode.id !== nodeId) return prev;
        return polygon;
      });
    },
    [editingNode]
  );

  const draftPositions = useMemo(() => {
    if (!drawnFeature) return [];
    const ring = drawnFeature.geometry.coordinates[0] || [];
    return ring.map(([lng, lat]) => [lat, lng] as [number, number]);
  }, [drawnFeature]);

  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-gray-100">
      <div
        className={`relative h-full transition-all duration-300 ${
          mode ? "w-full md:w-[62%] lg:w-[68%]" : "w-full"
        }`}
      >
        {/* Banner superior de estado */}
        <div className="pointer-events-none absolute top-4 left-1/2 z-[1000] -translate-x-1/2">
          {mode === "create" && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-blue-200 bg-white/95 px-4 py-2 text-xs font-medium text-gray-800 shadow-lg backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
              <span>Borrador listo. Completa los datos para crear el nodo.</span>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-gray-700 hover:bg-gray-200"
              >
                <X className="h-3 w-3" />
                Cancelar
              </button>
            </div>
          )}

          {mode === "edit" && editingNode && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-emerald-200 bg-white/95 px-4 py-2 text-xs font-medium text-gray-800 shadow-lg backdrop-blur">
              <Pencil className="h-3.5 w-3.5 text-emerald-600" />
              <span>Editando {editingNode.name}</span>
              <button
                type="button"
                onClick={handleCancel}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-0.5 text-gray-700 hover:bg-gray-200"
              >
                <X className="h-3 w-3" />
                Salir
              </button>
            </div>
          )}

          {!mode && (
            <div className="flex items-center gap-2 rounded-full border border-gray-200 bg-white/95 px-4 py-2 text-xs font-medium text-gray-700 shadow-md backdrop-blur">
              <Pentagon className="h-4 w-4 text-blue-600" />
              <span>
                Dibuja un nodo nuevo o haz doble clic en uno existente para editarlo
              </span>
            </div>
          )}
        </div>

        <MapContainer
          center={initialCenter}
          zoom={14}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {nodes.map((node) => (
            <NodePolygon
              key={node.id}
              node={node}
              isEditing={mode === "edit"}
              editingNodeId={editingNode?.id}
              onDblClick={handleNodeDblClick}
              onPolygonEdited={handlePolygonEdited}
            />
          ))}

          {mode === "create" && drawnFeature && (
            <Polygon
              positions={draftPositions}
              pathOptions={{
                color: "#dc2626",
                weight: 3,
                fillOpacity: 0.25,
                dashArray: "6, 6",
              }}
            >
              <Tooltip sticky>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-red-700">
                  <Info className="h-3.5 w-3.5" />
                  Borrador de nuevo nodo
                </div>
              </Tooltip>
            </Polygon>
          )}

          <MapControls
            setDrawnFeature={setDrawnFeature}
            setEditingNode={setEditingNode}
            editingNode={editingNode}
            isCreating={mode === "create"}
          />
        </MapContainer>
      </div>

      {/* Panel lateral de Creación */}
      {mode === "create" && drawnFeature && (
        <aside className="fixed inset-x-0 bottom-0 z-[1100] h-[72vh] rounded-t-2xl border-t border-gray-200 bg-white shadow-2xl md:static md:h-full md:w-[38%] md:rounded-none md:border-l md:border-t-0 lg:w-[32%]">
          <CreateNodeForm
            drawnFeature={drawnFeature}
            isLoading={isLoading}
            onNodeCreated={async (payload) => {
              await onNodeCreated(payload);
              handleCancel();
            }}
            onCancel={handleCancel}
          />
        </aside>
      )}

      {/* Panel lateral de Edición / Eliminación */}
      {mode === "edit" && editingNode && (
        <aside className="fixed inset-x-0 bottom-0 z-[1100] h-[76vh] rounded-t-2xl border-t border-gray-200 bg-white shadow-2xl md:static md:h-full md:w-[38%] md:rounded-none md:border-l md:border-t-0 lg:w-[32%]">
          <EditNodeForm
            node={editingNode}
            editedPolygon={editedPolygon ?? editingNode.polygon}
            isLoading={isLoading}
            onNodeEdited={async (id, payload) => {
              await onNodeEdited(id, payload);
              handleCancel();
            }}
            onNodeDeleted={async (id) => {
              await onNodeDeleted(id);
              handleCancel();
            }}
            onCancel={handleCancel}
          />
        </aside>
      )}
    </div>
  );
};