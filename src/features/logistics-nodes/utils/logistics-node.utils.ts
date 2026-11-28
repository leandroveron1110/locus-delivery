import L from "leaflet";

export function polygonToLatLngs(
  polygon: GeoJSON.Polygon,
): L.LatLngExpression[][] {
  return polygon.coordinates.map((ring) =>
    ring.map(([lng, lat]) => [lat, lng] as L.LatLngTuple),
  );
}

export function layerToPolygon(layer: L.Polygon): GeoJSON.Polygon {
  const coordinates = layer.getLatLngs() as L.LatLng[][];

  return {
    type: "Polygon",
    coordinates: coordinates.map((ring) =>
      ring.map((point) => [point.lng, point.lat]),
    ),
  };
}

export function isValidPolygon(polygon: GeoJSON.Polygon): boolean {
  if (polygon.type !== "Polygon" || polygon.coordinates.length === 0) {
    return false;
  }

  return polygon.coordinates.every((ring) => {
    if (ring.length < 4) return false;

    const first = ring[0];
    const last = ring[ring.length - 1];

    return (
      first[0] === last[0] &&
      first[1] === last[1] &&
      ring.every(
        ([lng, lat]) =>
          Number.isFinite(lng) &&
          Number.isFinite(lat) &&
          lng >= -180 &&
          lng <= 180 &&
          lat >= -90 &&
          lat <= 90,
      )
    );
  });
}

export function getNodeColor(
  node: { isActive: boolean },
  selected: boolean,
): string {
  if (!node.isActive) return "#737373";
  if (selected) return "#16a34a";
  return "#2563eb";
}
