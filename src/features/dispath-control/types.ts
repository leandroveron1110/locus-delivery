/**
 * Contrato recibido del backend.
 * Mantener estos tipos alineados con el DTO real; no agregar campos que la API no entrega.
 */
export interface ApiResponse<T> {
  data: T;
  error: string | null;
  success: boolean;
  timestamp: string;
}

export type DeliveryCommandSource = "LOGISTICS_PANEL" | "BUSINESS_PANEL";

export type DeliveryCommandStatus =
  | "PENDING"
  | "QUOTED"
  | "ACCEPTED"
  | "ASSIGNED"
  | "IN_TRANSIT"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

export type DeliveryStopStatus =
  | "PENDING"
  | "ASSIGNED"
  | "ACCEPTED"
  | "IN_TRANSIT"
  | "DELIVERED"
  | "FAILED"
  | "CANCELLED";

export interface DeliveryOriginSnapshot {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  nodeId: string | null;
  nodeName: string | null;
  nodeCode: string | null;
}

export interface DeliveryDestination {
  address: string;
  latitude: number | null;
  longitude: number | null;
  status: DeliveryStopStatus;
}

export interface DeliveryStopExecution {
  status: DeliveryStopStatus;
  courierId: string | null;
  courierName: string | null;
  courierPhone: string | null;
  courierNumber: number | null;
}

/** Una fila representa un Command y, cuando existe, uno de sus Stops. */
export interface DeliveryCommandListItem {
  commandId: string;
  source: DeliveryCommandSource;
  logisticsStatus: DeliveryCommandStatus;
  businessStatus: string;
  createdAt: string;
  updatedAt: string;
  commandNotes: string | null;
  commandFailureReason: string | null;
  origin: DeliveryOriginSnapshot;
  stopId: string | null;
  destination: DeliveryDestination | null;
  delivery: DeliveryStopExecution | null;
  distanceKm: number | null;
  quotedCost: number | null;
  paymentAmount: number | null;
  stopNotes: string | null;
  stopFailureReason: string | null;
}

export interface ListActiveCommandsResponse {
  items: DeliveryCommandListItem[];
  pagination: {
    hasMore: boolean;
    nextCursor: string | null;
  };
  meta: {
    commandCount: number;
    stopCount: number;
  };
}

/** Modelo de presentación agregado: la API entrega una fila por Stop. */
export interface DispatchStop {
  id: string;
  destination: DeliveryDestination | null;
  execution: DeliveryStopExecution | null;
  distanceKm: number | null;
  quotedCost: number | null;
  paymentAmount: number | null;
  notes: string | null;
  failureReason: string | null;
}

export interface DispatchCommand {
  id: string;
  source: DeliveryCommandSource;
  logisticsStatus: DeliveryCommandStatus;
  businessStatus: string;
  createdAt: string;
  updatedAt: string;
  commandNotes: string | null;
  failureReason: string | null;
  origin: DeliveryOriginSnapshot;
  stops: DispatchStop[];
}

export interface DispatchCourier {
  id: string;
  fullName: string;
  phone: string;
  assignedStops: number;
}

export type DispatchView = "map" | "merchant" | "command" | "courier";
export type DispatchStatusFilter = "ALL" | DeliveryCommandStatus;
