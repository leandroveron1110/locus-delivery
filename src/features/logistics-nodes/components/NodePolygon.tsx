"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import { Polygon, Tooltip } from "react-leaflet";
import L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import { LogisticsNode } from "../types/logistics-node";

interface NodePolygonProps {
  node: LogisticsNode;
  isEditing: boolean;
  editingNodeId?: string;
  onDblClick: (node: LogisticsNode) => void;
  onPolygonEdited: (nodeId: string, polygon: GeoJSON.Polygon) => void;
}

const NodePolygonComponent = ({
  node,
  isEditing,
  editingNodeId,
  onDblClick,
  onPolygonEdited,
}: NodePolygonProps) => {
  const polygonRef = useRef<L.Polygon | null>(null);
  const isCurrentEditing = Boolean(isEditing && editingNodeId === node.id);

  const positions = useMemo(
    () =>
      (node.polygon.coordinates[0] || []).map(
        ([lng, lat]) => [lat, lng] as [number, number]
      ),
    [node.polygon]
  );

  useEffect(() => {
    const layer = polygonRef.current;
    if (!layer) return;

    const handleLayerEdit = () => {
      const geoJson = layer.toGeoJSON() as unknown as {
        geometry?: GeoJSON.Polygon;
      };
      if (geoJson.geometry?.type === "Polygon") {
        onPolygonEdited(node.id, geoJson.geometry);
      }
    };

    if (isCurrentEditing) {
      layer.pm?.enable({
        allowSelfIntersection: false,
      });
      layer.on("pm:edit", handleLayerEdit);
    } else {
      layer.pm?.disable();
    }

    return () => {
      layer.off("pm:edit", handleLayerEdit);
      layer.pm?.disable();
    };
  }, [isCurrentEditing, node.id, onPolygonEdited]);

  let color = "#2563eb";
  let weight = 2;
  let fillOpacity = 0.18;

  if (!node.isActive) {
    color = "#64748b";
    weight = 1.5;
    fillOpacity = 0.12;
  } else if (isCurrentEditing) {
    color = "#16a34a";
    weight = 3.5;
    fillOpacity = 0.3;
  }

  const handleClick = (e: L.LeafletMouseEvent) => {
    L.DomEvent.stopPropagation(e);
  };

  return (
    <Polygon
      ref={polygonRef}
      positions={positions}
      pathOptions={{ color, weight, fillOpacity }}
      eventHandlers={{
        dblclick: () => onDblClick(node),
        click: handleClick,
      }}
    >
      <Tooltip sticky direction="top" opacity={0.96}>
        <div className="min-w-[160px] space-y-1.5 p-0.5 text-xs">
          <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-1">
            <span className="font-bold text-gray-900">{node.name}</span>
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-gray-700">
              {node.code}
            </span>
          </div>

          {node.description && (
            <p className="line-clamp-2 text-gray-600">{node.description}</p>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  node.isActive ? "bg-emerald-500" : "bg-gray-400"
                }`}
              />
              <span className="font-medium text-gray-700">
                {node.isActive ? "Operativo" : "Inactivo"}
              </span>
            </div>
            <span className="text-[11px] text-gray-400">2x clic: editar</span>
          </div>
        </div>
      </Tooltip>
    </Polygon>
  );
};

export const NodePolygon = memo(
  NodePolygonComponent,
  (prev, next) =>
    prev.node.id === next.node.id &&
    prev.node.name === next.node.name &&
    prev.node.code === next.node.code &&
    prev.node.description === next.node.description &&
    prev.node.isActive === next.node.isActive &&
    prev.node.polygon === next.node.polygon &&
    prev.editingNodeId === next.editingNodeId &&
    prev.isEditing === next.isEditing &&
    prev.onPolygonEdited === next.onPolygonEdited
);