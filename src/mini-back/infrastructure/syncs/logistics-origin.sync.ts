import { db } from "@/mini-back/infrastructure/dexie/db";
import { fetchAllLogisticsOrigin, mapRemoteLogisticsOrigin } from "../network/logistics-origin/logistics-origin.api";


export async function syncLogisticsOrigins() {
  // 1. Consultamos el servidor.
  const response = await fetchAllLogisticsOrigin();

  console.log("response", response)

  if(!response) {
    throw new Error("No se pudieron obtener los puntos de retiro");

  }

  const remoteOrigins = response;

  // 2. Consultamos los registros locales.
  const localOrigins = await db.logisticsOrigin.toArray();

  // 3. Indexamos los registros existentes por ID del servidor.
  const localByRemoteId = new Map(
    localOrigins
      .filter((origin) => origin.id !== null)
      .map((origin) => [origin.id!, origin])
  );

  const syncedAt = new Date();

  // 4. Transformamos la respuesta conservando los ID locales.
  const originsToSave = remoteOrigins.map((remote) => {
    const existing = localByRemoteId.get(remote.id);

    return {
      ...mapRemoteLogisticsOrigin(
        remote,
        existing?.idTemp
      ),
      lastSyncAt: syncedAt,
    };
  });

  console.log(originsToSave)
  // 5. Hidratamos IndexedDB.
  await db.transaction("rw", db.logisticsOrigin, async () => {
    await db.logisticsOrigin.bulkPut(originsToSave);
  });

  return originsToSave;
}