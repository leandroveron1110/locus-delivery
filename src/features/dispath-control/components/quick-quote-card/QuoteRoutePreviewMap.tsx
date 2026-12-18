"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { DestinationCoordinates } from "@/features/dispath-control/components/commands/table/components/command-detail/command-detail/types";

interface QuoteRoutePreviewMapProps {
  origin: DestinationCoordinates;
  originLabel?: string;
  destination: DestinationCoordinates | null;
  destinationLabel?: string;
  /** Si es false, el destino no se puede mover ni haciendo clic ni arrastrando. */
  editable?: boolean;
  onDestinationChange?: (coords: DestinationCoordinates) => void;
  className?: string;
}

const ORIGIN_ICON = L.divIcon({
  className: "custom-origin-marker",
  html: `
    <div style="
      width: 16px;
      height: 16px;
      border-radius: 9999px;
      background: #10b981;
      border: 2.5px solid #ecfdf5;
      box-shadow: 0 0 0 4px rgba(16,185,129,0.28), 0 2px 8px rgba(0,0,0,0.45);
    "></div>
  `,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

const DESTINATION_ICON = L.divIcon({
  className: "custom-destination-marker",
  html: `
    <div style="
      width: 18px;
      height: 18px;
      border-radius: 9999px;
      background: #f43f5e;
      border: 2.5px solid #fff1f2;
      box-shadow: 0 0 0 4px rgba(244,63,94,0.32), 0 2px 8px rgba(0,0,0,0.45);
      cursor: grab;
    "></div>
  `,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export function QuoteRoutePreviewMap({
  origin,
  originLabel = "Origen",
  destination,
  destinationLabel = "Destino (arrastrable)",
  editable = true,
  onDestinationChange,
  className = "h-56 w-full",
}: QuoteRoutePreviewMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);

  const onDestinationChangeRef = useRef(onDestinationChange);
  onDestinationChangeRef.current = onDestinationChange;

  const editableRef = useRef(editable);
  editableRef.current = editable;

  // Inicialización del mapa (una sola vez)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [origin.latitude, origin.longitude],
      zoom: 14,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
    }).addTo(map);

    map.on("click", (event: L.LeafletMouseEvent) => {
      if (!editableRef.current || !onDestinationChangeRef.current) return;
      onDestinationChangeRef.current({
        latitude: Number(event.latlng.lat.toFixed(6)),
        longitude: Number(event.latlng.lng.toFixed(6)),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      originMarkerRef.current = null;
      destMarkerRef.current = null;
      routeLineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Actualización de origen (fijo)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const latLng: L.LatLngExpression = [origin.latitude, origin.longitude];

    if (!originMarkerRef.current) {
      originMarkerRef.current = L.marker(latLng, {
        icon: ORIGIN_ICON,
        draggable: false,
        title: originLabel,
      }).addTo(map);
    } else {
      originMarkerRef.current.setLatLng(latLng);
    }

    originMarkerRef.current.bindTooltip(originLabel, {
      direction: "top",
      offset: [0, -10],
    });
  }, [origin.latitude, origin.longitude, originLabel]);

  // Actualización de destino (arrastrable) + línea + encuadre
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!destination) {
      destMarkerRef.current?.remove();
      destMarkerRef.current = null;
      routeLineRef.current?.remove();
      routeLineRef.current = null;
      map.setView([origin.latitude, origin.longitude], 14, { animate: true });
      return;
    }

    const originLatLng: L.LatLngTuple = [origin.latitude, origin.longitude];
    const destLatLng: L.LatLngTuple = [
      destination.latitude,
      destination.longitude,
    ];

    if (!destMarkerRef.current) {
      const marker = L.marker(destLatLng, {
        icon: DESTINATION_ICON,
        draggable: editable,
        title: destinationLabel,
      }).addTo(map);

      marker.on("dragend", () => {
        if (!editableRef.current || !onDestinationChangeRef.current) return;
        const pos = marker.getLatLng();
        onDestinationChangeRef.current({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
        });
      });

      destMarkerRef.current = marker;
    } else {
      destMarkerRef.current.setLatLng(destLatLng);
      if (editable) {
        destMarkerRef.current.dragging?.enable();
      } else {
        destMarkerRef.current.dragging?.disable();
      }
    }

    destMarkerRef.current.bindTooltip(destinationLabel, {
      direction: "top",
      offset: [0, -10],
    });

    if (!routeLineRef.current) {
      routeLineRef.current = L.polyline([originLatLng, destLatLng], {
        color: "#22d3ee",
        weight: 3,
        dashArray: "6 6",
        opacity: 0.9,
      }).addTo(map);
    } else {
      routeLineRef.current.setLatLngs([originLatLng, destLatLng]);
    }

    const bounds = L.latLngBounds([originLatLng, destLatLng]);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 16, animate: true });
  }, [
    origin.latitude,
    origin.longitude,
    destination,
    destinationLabel,
    editable,
  ]);

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#080d15]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-2 text-[10px]">
        <div className="flex items-center gap-3 text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Origen (fijo)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Destino
          </span>
        </div>

        {editable && (
          <span className="text-[10px] font-medium text-cyan-400">
            Clic o arrastrá el destino
          </span>
        )}
      </div>

      <div ref={containerRef} className={className} />
    </div>
  );
}