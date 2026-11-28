import { apiGet } from "@/lib/apiFetch";

// ============================================================
// TYPES
// ============================================================

export interface ControlNodeMetrics {
  commandsCount: number;
  totalStopsCount: number;
  pendingStopsCount: number;
  assignedStopsCount: number;
  acceptedStopsCount: number;
  pickedUpStopsCount: number;
}

export interface ControlCommandMetrics {
  totalStopsCount: number;
  pendingStopsCount: number;
  assignedStopsCount: number;
  acceptedStopsCount: number;
  pickedUpStopsCount: number;
}

export interface ControlCommandOrigin {
  name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface ControlNodeSnapshot {
  id: string;
  metrics: ControlNodeMetrics;
}

export interface ControlCommandSnapshot {
  id: string;
  nodeId: string | null;
  source: "BUSINESS_APP" | "LOGISTICS_PANEL" | "CONSUMER_APP" | "API";
  logisticsStatus:
    | "PENDING"
    | "QUOTED"
    | "ACCEPTED"
    | "ASSIGNED"
    | "IN_TRANSIT"
    | "COMPLETED"
    | "REJECTED"
    | "CANCELLED";

  origin: ControlCommandOrigin;
  metrics: ControlCommandMetrics;
  createdAt: string;
}

export interface ControlNodesSnapshot {
  generatedAt: string;
  nodes: ControlNodeSnapshot[];
  commands: ControlCommandSnapshot[];
  unassignedCommands: ControlCommandSnapshot[];
}

// ============================================================
// API
// ============================================================

// Este path debe coincidir con la ruta que exponga el controller
// del backend para obtener el snapshot de control logístico.
const CONTROL_NODES_SNAPSHOT_ENDPOINT = "/logistics/control-nodes";

export async function getControlNodesSnapshot(
  deliveryCompanyId: string,
): Promise<ControlNodesSnapshot | null> {
  const response = await apiGet<ControlNodesSnapshot>(
    `${CONTROL_NODES_SNAPSHOT_ENDPOINT}/${deliveryCompanyId}`,
  );

  return response;
}
