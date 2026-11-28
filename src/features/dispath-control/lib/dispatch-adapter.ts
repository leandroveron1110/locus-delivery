import type {
  ApiResponse,
  DispatchCommand,
  DispatchStop,
  ListActiveCommandsResponse,
} from "../types";

/**
 * La API devuelve una fila por Stop, repitiendo los datos del Command.
 * Este adaptador agrupa esas filas para que la UI trabaje con Commands y Stops.
 *
 * Un item con stopId === null representa un Command sin Stops.
 */
export function groupCommandItems(items: ListActiveCommandsResponse["items"]): DispatchCommand[] {
  const grouped = new Map<string, DispatchCommand>();

  for (const item of items) {
    let command = grouped.get(item.commandId);

    if (!command) {
      command = {
        id: item.commandId,
        source: item.source,
        logisticsStatus: item.logisticsStatus,
        businessStatus: item.businessStatus,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        commandNotes: item.commandNotes,
        failureReason: item.commandFailureReason,
        origin: item.origin,
        stops: [],
      };
      grouped.set(item.commandId, command);
    }

    // null significa que el Command todavía no tiene un Stop asociado.
    if (item.stopId === null) continue;

    const stop: DispatchStop = {
      id: item.stopId,
      destination: item.destination,
      execution: item.delivery,
      distanceKm: item.distanceKm,
      quotedCost: item.quotedCost,
      paymentAmount: item.paymentAmount,
      notes: item.stopNotes,
      failureReason: item.stopFailureReason,
    };

    // Evita duplicar un Stop si la API llegara a repetir una fila.
    if (!command.stops.some((existing) => existing.id === stop.id)) {
      command.stops.push(stop);
    }
  }

  return [...grouped.values()].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export function unwrapApiResponse<T>(response: ApiResponse<T>): T {
  if (!response.success || response.error) {
    throw new Error(response.error || "La API informó que la operación no fue exitosa.");
  }
  return response.data;
}
