import type { LocalDeliveryQuote } from "@/mini-back/infrastructure/dexie/schemas/local-delivery-quote";

export class DeliveryQuoteMemoryCache {
  private readonly store = new Map<string, LocalDeliveryQuote>();

  get(cacheKey: string, ttlMs?: number): LocalDeliveryQuote | null {
    const entry = this.store.get(cacheKey);
    if (!entry) {
      return null;
    }

    if (this.isExpired(entry, ttlMs)) {
      this.store.delete(cacheKey);
      return null;
    }

    return entry;
  }

  set(quote: LocalDeliveryQuote): void {
    this.store.set(quote.cacheKey, quote);
  }

  delete(cacheKey: string): void {
    this.store.delete(cacheKey);
  }

  clear(): void {
    this.store.clear();
  }

  isExpired(entry: LocalDeliveryQuote, ttlMs?: number): boolean {
    if (!ttlMs || ttlMs <= 0) {
      return false;
    }
    return Date.now() - entry.cachedAt > ttlMs;
  }
}

export const deliveryQuoteMemoryCache = new DeliveryQuoteMemoryCache();
