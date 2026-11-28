import {
  LogisticsOrigin,
  LogisticsOriginPort,
} from "@/mini-back/core/logistics-origin-core/public";

import { db } from "../db";

import { fetchCreateLogisticsOrigin } from "../../network/logistics-origin/logistics-origin.api";

export class LogisticsOriginRepository implements LogisticsOriginPort {
  async create(origin: LogisticsOrigin): Promise<LogisticsOrigin> {
    const now = new Date();

    // 1. Persistir primero en Dexie.
    await db.logisticsOrigin.add({
      ...origin,
      isActive: true,

      syncStatus: "PENDING",
      lastSyncAt: null,
      syncError: null,

      createdAt: now,
      updatedAt: now,
    });

    // 2. Intentar sincronizar con el servidor.
    try {
      const remoteOrigin = await fetchCreateLogisticsOrigin({
        deliveryCompanyId: origin.deliveryCompanyId,
        businessId: origin.businessId,
        name: origin.name,
        phone: origin.phone,
        address: origin.address,
        latitude: origin.latitude,
        longitude: origin.longitude,
        nodeId: origin.nodeId,  
        defaultNotes: origin.defaultNotes,
      });

      if (!remoteOrigin?.id) {
        return origin;
      }

      // 3. Actualizar el registro local.
      const syncedAt = new Date();

      await db.logisticsOrigin.update(origin.idTemp, {
        id: remoteOrigin.id,
        syncStatus: "SYNCED",
        lastSyncAt: syncedAt,
        syncError: null,
        updatedAt: syncedAt,
      });

      return {
        ...origin,
        id: remoteOrigin.id,
      };
    } catch (error) {
      // 4. El registro continúa guardado localmente.
      // Queda pendiente para sincronización posterior.

      await db.logisticsOrigin.update(origin.idTemp, {
        syncStatus: "PENDING",
        syncError:
          error instanceof Error
            ? error.message
            : "Error desconocido al sincronizar",
        updatedAt: new Date(),
      });

      return {
        ...origin,
        id: null,
      };
    }
  }
}
