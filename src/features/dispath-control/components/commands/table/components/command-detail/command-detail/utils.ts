import type { DeliveryCommandListItem } from "@/features/dispath-control/types";
import type { CourierOption } from "./types";

export function formatTimeShort(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Hora desc.";
  return date.toLocaleTimeString("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateFull(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha desconocida";
  return date.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatMoney(value: number | null | undefined) {
  if (value === null || value === undefined) return "Sin tarifa";
  return value.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

export function formatCoords(
  lat: number | null | undefined,
  lng: number | null | undefined,
) {
  if (lat == null || lng == null) return "Sin coordenadas";
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function getEffectiveStatus(item: DeliveryCommandListItem) {
  if (
    item.logisticsStatus === "CANCELLED" ||
    item.logisticsStatus === "REJECTED"
  ) {
    return item.logisticsStatus;
  }

  return item.stopId
    ? item.delivery?.status ??
        item.destination?.status ??
        item.logisticsStatus
    : item.logisticsStatus;
}

export function parseOptionalNonNegativeNumber(
  raw: string,
): number | null | "INVALID" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed.replace(",", "."));
  if (!Number.isFinite(num) || num < 0) return "INVALID";
  return num;
}

export function formatCourierLabel(courier: CourierOption) {
  const numPart = courier.number != null ? `#${courier.number} · ` : "";
  return `${numPart}${courier.name}`;
}
