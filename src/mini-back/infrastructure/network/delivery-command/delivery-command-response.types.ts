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

export interface DeliveryCommandListItem {
  // Identidad de la solicitud
  commandId: string;
  source: DeliveryCommandSource;

  // Estado general del Command
  logisticsStatus: DeliveryCommandStatus;
  businessStatus: string;

  logisticsOriginId: string | null;
  businessId: string | null;

  // Fechas
  createdAt: string;
  updatedAt: string;

  // Información general
  commandNotes: string | null;
  commandFailureReason: string | null;

  // Origen de la solicitud
  origin: DeliveryOriginSnapshot;

  // Identidad del destino individual
  // Puede ser null cuando el Command no tiene Stops.
  stopId: string | null;

  // Información del destino
  destination: DeliveryDestination | null;

  // Información de ejecución logística
  delivery: DeliveryStopExecution | null;

  // Valores económicos y distancia
  distanceKm: number | null;
  quotedCost: number | null;
  paymentAmount: number | null;

  // Información propia del Stop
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
