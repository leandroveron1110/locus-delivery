import { db } from "../db";
import type { LocalDeliveryQuote } from "../schemas/local-delivery-quote";

export class DeliveryQuoteRepository {
  async getByKey(cacheKey: string): Promise<LocalDeliveryQuote | undefined> {
    return db.deliveryQuotes.get(cacheKey);
  }

  async save(quote: LocalDeliveryQuote): Promise<void> {
    await db.deliveryQuotes.put(quote);
  }

  async deleteByKey(cacheKey: string): Promise<void> {
    await db.deliveryQuotes.delete(cacheKey);
  }

  async deleteOlderThan(maxAgeMs: number): Promise<number> {
    const cutoff = Date.now() - maxAgeMs;
    return db.deliveryQuotes.where("cachedAt").below(cutoff).delete();
  }

  async clearAll(): Promise<void> {
    await db.deliveryQuotes.clear();
  }
}

export const deliveryQuoteRepository = new DeliveryQuoteRepository();