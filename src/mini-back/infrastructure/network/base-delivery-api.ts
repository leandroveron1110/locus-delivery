import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/apiFetch";

export enum CommandAssignmentStatus {
  ASSIGNED = "ASSIGNED",
  GOING_TO_PICKUP = "GOING_TO_PICKUP",
  PICKED_UP = "PICKED_UP",
  DELIVERED = "DELIVERED",
  RELEASED = "RELEASED",
  CANCELLED = "CANCELLED",
}

export interface DeliveryCommandAssignment {
  id: string;
  commandId: string;
  courierId: string;
  status: CommandAssignmentStatus;
  assignedAt: string;
  acceptedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  releasedAt: string | null;
  courier?: {
    id: string;
    fullName: string;
    phone: string | null;
    vehicleType: string;
  };
}

export enum BusinessCommandStatusV2 {
  PENDING = "PENDING",
  QUOTE_REQUESTED = "QUOTE_REQUESTED",
  REVIEWING_QUOTE = "REVIEWING_QUOTE",
  DISPATCH_REQUESTED = "DISPATCH_REQUESTED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum LogisticsCommandStatusV2 {
  PENDING = "PENDING",
  QUOTED = "QUOTED",
  ACCEPTED = "ACCEPTED",
  ASSIGNED = "ASSIGNED",
  IN_TRANSIT = "IN_TRANSIT",
  COMPLETED = "COMPLETED",
  REJECTED = "REJECTED",
}

/**
 * Representación completa de DeliveryCommandV2.
 * Los campos DateTime del servidor se reciben como strings JSON.
 */
export interface DeliveryCommandV2 {
  id: string;
  businessId: string;
  orderId: string;

  businessStatus: BusinessCommandStatusV2;
  logisticsStatus: LogisticsCommandStatusV2;

  originName: string | null;
  originAddress: string | null;
  originLatitude: number | null;
  originLongitude: number | null;

  destinationAddress: string | null;
  destinationLatitude: number | null;
  destinationLongitude: number | null;
  distanceKm: number | null;

  nodeId: string | null;
  notes: string | null;

  quotedCost: number | null;
  externalId: string | null;
  failureReason: string | null;

  requiredCouriers: number;
  assignedCouriers?: number;
  paymentAmount?: number | null;
  assignments?: DeliveryCommandAssignment[];
  isShareable: boolean;

  createdAt: string;
  updatedAt: string;
}

export interface DistancePricingResult {
  price: number;
  basePrice: number;

  distanceKm: number;
  measuredDistanceKm: number;
  distanceCalculationMethod: string;
  distanceAdjustmentKm: number;

  demandLevel: string;
  demandPercentage: number;

  weatherLevel: string;
  weatherPercentage: number;

  appliedAdditionalPercentage: number;

  configVersion: string;
  calculatedAt: string;

  originCoords: {
    lat: number;
    lng: number;
  };

  destinationCoords: {
    lat: number;
    lng: number;
  };
}

export interface PricingConditions {
  demandLevel: "NORMAL" | "ELEVATED" | "HIGH" | "CRITICAL";
  weatherLevel: "NORMAL" | "ADVERSE" | "VERY_ADVERSE";
  serviceSuspended: boolean;
}

export const DEFAULT_PRICING_CONDITIONS: PricingConditions = {
  demandLevel: "NORMAL",
  weatherLevel: "NORMAL",
  serviceSuspended: false,
};

export interface CalculateDistancePayload {
  lat1: number;
  lon1: number;
  lat2: number;
  lon2: number;
  conditions: PricingConditions;
}

export type DeliveryCommandV2WithAssignments = DeliveryCommandV2;

export interface BaseQuoteOrderInput {
  quotedCost: number;
}

export type BaseDeliveryCommandResponse = DeliveryCommandV2;

export async function baseAssignCourierToCommand(
  commandId: string,
  courierId: string,
): Promise<DeliveryCommandV2WithAssignments | null> {
  return apiPatch<DeliveryCommandV2WithAssignments>(
    `/delivery-commands-v2/${encodeURIComponent(commandId)}/assign-courier`,
    { courierId },
  );
}

export async function calculateDistance(
  payload: CalculateDistancePayload,
): Promise<DistancePricingResult | null> {
  const cal = await apiPost<DistancePricingResult>(
    `/delivery-zones/calculate-distance`, payload
  );

  return cal
}

export async function updateCommandAssignmentProgress(
  commandId: string,
  courierId: string,
  status: CommandAssignmentStatus,
): Promise<DeliveryCommandV2WithAssignments | null> {
  return apiPatch<DeliveryCommandV2WithAssignments>(
    `/delivery-commands-v2/${encodeURIComponent(commandId)}/assignment-progress`,
    { courierId, status },
  );
}

/**
 * Obtiene las solicitudes pendientes de cotización.
 */
export async function fetchBaseUrgentQuotes(
  nodeId?: string,
): Promise<DeliveryCommandV2[]> {
  const params = new URLSearchParams();

  if (nodeId) {
    params.set("nodeId", nodeId);
  }

  const query = params.size > 0 ? `?${params.toString()}` : "";

  const result = await apiGet<DeliveryCommandV2[]>(
    `/delivery-commands-v2/panel/base/urgent-quotes${query}`,
  );

  return result ?? [];
}

export async function fetchBaseDeleteAll() {
  await apiDelete(`/delivery-commands-v2`);
}

/**
 * Obtiene los despachos pendientes de gestión logística.
 */
export async function fetchBasePendingDispatches(
  nodeId?: string,
): Promise<DeliveryCommandV2[]> {
  const params = new URLSearchParams();

  if (nodeId) {
    params.set("nodeId", nodeId);
  }

  const query = params.size > 0 ? `?${params.toString()}` : "";

  const result = await apiGet<DeliveryCommandV2[]>(
    `/delivery-commands-v2/panel/base/pending-dispatches${query}`,
  );

  return result ?? [];
}

export async function baseQuoteOrder(
  id: string,
  quotedCost: number,
): Promise<BaseDeliveryCommandResponse | null> {
  const payload: BaseQuoteOrderInput = {
    quotedCost,
  };

  return apiPatch<BaseDeliveryCommandResponse>(
    `/delivery-commands-v2/${encodeURIComponent(id)}/base/quote`,
    payload,
  );
}

export async function baseAcceptDispatch(
  id: string,
): Promise<BaseDeliveryCommandResponse | null> {
  return apiPatch<BaseDeliveryCommandResponse>(
    `/delivery-commands-v2/${encodeURIComponent(id)}/base/accept`,
  );
}

export async function baseAssignedDispatch(
  id: string,
): Promise<BaseDeliveryCommandResponse | null> {
  return apiPatch<BaseDeliveryCommandResponse>(
    `/delivery-commands-v2/${encodeURIComponent(id)}/base/assigned`,
  );
}

export async function baseCompletedDispatch(
  id: string,
): Promise<BaseDeliveryCommandResponse | null> {
  return apiPatch<BaseDeliveryCommandResponse>(
    `/delivery-commands-v2/${encodeURIComponent(id)}/base/in-completed`,
  );
}

export async function baseDestinationCoords(
  id: string,
  dto: {
    destinationAddress: string;
    destinationLatitude: number;
    destinationLongitude: number;
  },
): Promise<BaseDeliveryCommandResponse | null> {
  return apiPatch<BaseDeliveryCommandResponse>(
    `/delivery-commands-v2/coords/${encodeURIComponent(id)}`,
    dto,
  );
}