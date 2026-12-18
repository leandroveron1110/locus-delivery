import { apiPatch, apiPost } from "@/lib/apiFetch";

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


export interface AssignatedStopBody {
  readonly stopId: string;
  readonly courierId: string;

  /**
   * Empresa logística desde cuyo contexto autenticado
   * se realiza la operación.
   *
   * Debe ser proporcionada por la frontera de aplicación,
   * nunca confiada directamente al frontend.
   */
  readonly deliveryCompanyId: string;

  /**
   * Información de auditoría.
   */
  readonly assignedByType: "DISPATCHER";
  readonly assignedById: string | null;
}

export async function assingatedStopsApi(body: AssignatedStopBody){
  const result = await apiPost<{assignmentId: string}>(`/delivery-commands-v2/assig`, body);
  return result;
}

export async function reassingatedStopsApi(body: AssignatedStopBody){
  const result = await apiPost<{assignmentId: string}>(`/delivery-commands-v2/reassig`, body);
  return result;
}

export async function fetchtCancelDeliveryDispatchFinished(stopId: string) {
  await apiPatch(`/delivery-stop/cancel/${stopId}`)
}