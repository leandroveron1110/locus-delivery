import { db } from "../db";
import type { LocalDeliveryAddress } from "../schemas/local-delivery-address";

export class DeliveryAddressRepository {
  async getByAddressKey(
    addressKey: string,
  ): Promise<LocalDeliveryAddress | undefined> {
    return db.deliveryAddresses.where("addressKey").equals(addressKey).first();
  }

  async save(address: LocalDeliveryAddress): Promise<void> {
    await db.deliveryAddresses.put(address);
  }

  async updateCoordinates(
    addressKey: string,
    latitude: number,
    longitude: number,
    source: "ESRI" | "MANUAL",
  ): Promise<void> {
    const existing = await this.getByAddressKey(addressKey);

    if (!existing) return;

    await db.deliveryAddresses.update(existing.id, {
      latitude,
      longitude,
      source,
      manuallyAdjusted: source === "MANUAL",
      updatedAt: Date.now(),
    });
  }

  async deleteByAddressKey(addressKey: string): Promise<void> {
    const existing = await this.getByAddressKey(addressKey);

    if (!existing) return;

    await db.deliveryAddresses.delete(existing.id);
  }

  async findAll(): Promise<LocalDeliveryAddress[]> {
    return db.deliveryAddresses.orderBy("updatedAt").reverse().toArray();
  }

  async clearAll(): Promise<void> {
    await db.deliveryAddresses.clear();
  }
}

export const deliveryAddressRepository = new DeliveryAddressRepository();
