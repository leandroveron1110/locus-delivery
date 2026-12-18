import { db } from "@/mini-back/infrastructure/dexie/db";
import type { LocalCourier } from "@/mini-back/infrastructure/dexie/schemas/local-courier";
import type { Courier } from "../../network/courier-api";

function toLocalCourier(courier: Courier): LocalCourier {
  return {
    id: courier.id,
    courierNumber: courier.courierNumber,
    dni: courier.dni,
    fullName: courier.fullName,
    currentNodeId: courier.currentNodeId,
    deliveryCompanyId: courier.deliveryCompanyId,
    lastSeenAt: null,
    phone: courier.phone,
    vehicleType: courier.vehicleType,
    status: courier.status,
    isAvailable: courier.isAvailable,
    createdAt: courier.createdAt,
    updatedAt: courier.updatedAt,
    cachedAt: Date.now(),
  };
}

export const courierRepository = {
  async saveMany(couriers: Courier[]): Promise<void> {
    const localCouriers = couriers.map(toLocalCourier);

    await db.transaction("rw", db.couriers, async () => {
      await db.couriers.bulkPut(localCouriers);
    });
  },

  /**
   * Sincroniza los cadetes de una empresa: inserta/actualiza los actuales
   * y elimina los que ya no vienen del servidor.
   */
  async replaceByCompany(
    deliveryCompanyId: string,
    couriers: Courier[]
  ): Promise<LocalCourier[]> {
    const companyCouriers = couriers
      .filter((c) => c.deliveryCompanyId === deliveryCompanyId)
      .map(toLocalCourier);

    const incomingIds = new Set(companyCouriers.map((c) => c.id));

    await db.transaction("rw", db.couriers, async () => {
      const existingIds = await db.couriers
        .where("deliveryCompanyId")
        .equals(deliveryCompanyId)
        .primaryKeys();

      const idsToDelete = existingIds.filter((id) => !incomingIds.has(id));

      if (idsToDelete.length > 0) {
        await db.couriers.bulkDelete(idsToDelete);
      }

      if (companyCouriers.length > 0) {
        await db.couriers.bulkPut(companyCouriers);
      }
    });

    return companyCouriers;
  },

  async findAll(): Promise<LocalCourier[]> {
    return db.couriers.toArray();
  },

  async findById(id: string): Promise<LocalCourier | undefined> {
    return db.couriers.get(id);
  },

  async findByCompany(deliveryCompanyId: string): Promise<LocalCourier[]> {
    return db.couriers
      .where("deliveryCompanyId")
      .equals(deliveryCompanyId)
      .toArray();
  },

  async delete(id: string): Promise<void> {
    await db.couriers.delete(id);
  },

  async clear(): Promise<void> {
    await db.couriers.clear();
  },
};