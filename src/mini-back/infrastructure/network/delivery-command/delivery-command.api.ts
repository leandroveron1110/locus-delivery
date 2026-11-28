import { apiGet, apiPost } from "@/lib/apiFetch";
import { ListActiveCommandsResponse } from "./delivery-command-response.types";

export async function fetchCommandsActives(
  deliveryCompanyId: string,
  cursor?: string,
): Promise<ListActiveCommandsResponse | null> {
  const params = new URLSearchParams();

  params.set("deliveryCompanyId", deliveryCompanyId);

  if (cursor) {
    params.set("cursor", cursor);
  }

  const query = params.toString();

  const result = await apiGet<ListActiveCommandsResponse>(
    `/delivery-commands-v2/base/active?${query}`,
  );

  return result ?? null;
}

export type CommandSource =
  | "BUSINESS_APP"
  | "LOGISTICS_PANEL"
  | "CONSUMER_APP"
  | "API";

export interface CreateDeliveryStopInput {
  destinationAddress?: string;
  destinationLatitude?: number;
  destinationLongitude?: number;
  notes?: string;
}

export interface CreateDeliveryCommandInputV2 {
  source: CommandSource;
  deliveryCompanyId: string;
  businessId?: string;
  logisticsOriginId?: string;
  orderId?: string;
  originName?: string;
  originAddress?: string;
  originLatitude?: number;
  originLongitude?: number;
  nodeId?: string;
  notes?: string;
  externalId?: string;
  stops: CreateDeliveryStopInput[];
}

export async function apiCreateCommand(
  data: CreateDeliveryCommandInputV2,
): Promise<void> {
  await apiPost("/delivery-commands-v2", data);
}