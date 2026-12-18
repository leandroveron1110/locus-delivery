import { apiPatch } from "@/lib/apiFetch";

export interface UpdateDeliveryStopDestinationPayload {
  readonly stopId: string;
  readonly deliveryCompanyId: string;

  readonly address: string;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
  readonly distanceKm: number | null;
  readonly quotedCost: number | null;
  readonly paymentAmount: number | null;
  readonly notes: string | null;

  readonly actorType: "DISPATCHER";
}

export async function fetchDeliveryStopDestinationApi(
  payload: UpdateDeliveryStopDestinationPayload,
): Promise<void> {
  const result = await apiPatch(`/delivery-stop/destination`, {
    ...payload,
  });
}


export async function fetchtCancelDeliveryDispatchFinished(stopId: string) {
  await apiPatch(`/delivery-stop/cancel/${stopId}`)
}