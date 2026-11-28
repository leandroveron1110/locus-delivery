"use client";

import { useEffect, useCallback } from "react";
import { useMap } from "react-leaflet";
import * as L from "leaflet";
import "@geoman-io/leaflet-geoman-free";
import { DrawnFeature, LogisticsNode } from "../types/logistics-node";

type PMEvent = L.PMEvent;

interface MapControlsProps {
  setDrawnFeature: (feature: DrawnFeature | null) => void;
  setEditingNode: (node: LogisticsNode | null) => void;
  editingNode: LogisticsNode | null;
  isCreating: boolean;
}

export const MapControls = ({
  setDrawnFeature,
  setEditingNode,
  editingNode,
  isCreating,
}: MapControlsProps) => {
  const map = useMap();

  const onCreate = useCallback(
    (e: PMEvent) => {
      map.pm.disableDraw();
      const geoJson = e.layer.toGeoJSON() as unknown as DrawnFeature;
      e.layer.remove();
      setEditingNode(null);
      setDrawnFeature(geoJson);
    },
    [map, setDrawnFeature, setEditingNode]
  );

  const onRemove = useCallback(() => {
    setDrawnFeature(null);
    setEditingNode(null);
  }, [setDrawnFeature, setEditingNode]);

  useEffect(() => {
    map.pm.disableGlobalEditMode();
    map.pm.disableGlobalDragMode();
    map.pm.disableGlobalCutMode();

    map.pm.addControls({
      position: "topleft",
      drawPolygon: true,
      drawRectangle: true,
      editMode: false,
      cutPolygon: false,
      removalMode: false,
      drawMarker: false,
      drawCircle: false,
      drawCircleMarker: false,
      drawPolyline: false,
      drawText: false,
      dragMode: false,
      rotateMode: false,
    });

    map.on("pm:create", onCreate as L.LeafletEventHandlerFn);
    map.on("pm:remove", onRemove as L.LeafletEventHandlerFn);

    return () => {
      map.off("pm:create", onCreate as L.LeafletEventHandlerFn);
      map.off("pm:remove", onRemove as L.LeafletEventHandlerFn);
      map.pm.removeControls();
    };
  }, [map, onCreate, onRemove]);

  useEffect(() => {
    if (editingNode || isCreating) {
      map.pm.disableDraw();
    }
  }, [editingNode, isCreating, map]);

  return null;
};