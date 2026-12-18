import { db } from "@/mini-back/infrastructure/dexie/db";
import type { LocalDeliveryQuote } from "@/mini-back/infrastructure/dexie/schemas/local-delivery-quote";
import type { LocalLogisticsOrigin } from "@/mini-back/infrastructure/dexie/schemas/local-logistics-origin";
import type { DestinationCoordinates } from "@/features/dispath-control/components/commands/table/components/command-detail/command-detail/types";
import { FetchDeliveryQuoteResponse, PricingConditionsInput } from "../network/delivery-quote/delivery-quote.api";
import { deliveryQuoteMemoryCache } from "./delivery-quote.memory-cache";

const DEFAULT_QUOTE_TTL_MS = 1000 * 60 * 30; // 30 min

function coordKey(c: DestinationCoordinates) {
  return `${c.latitude.toFixed(5)},${c.longitude.toFixed(5)}`;
}

export function buildQuoteCacheKey(
  origin: LocalLogisticsOrigin,
  destination: DestinationCoordinates,
  conditions?: PricingConditionsInput,
  configVersion = "v1",
): string {
  const originKey = origin.id ?? origin.idTemp;
  const destKey = coordKey(destination);
  const demand = conditions?.demandLevel ?? "NORMAL";
  const weather = conditions?.weatherLevel ?? "NORMAL";
  const suspended = conditions?.serviceSuspended ? "1" : "0";

  return `${originKey}->${destKey}|${demand}|${weather}|${suspended}|${configVersion}`;
}

function toResponse(entry: LocalDeliveryQuote): FetchDeliveryQuoteResponse {
  return {
    price: entry.price,
    basePrice: entry.basePrice,
    distanceKm: entry.distanceKm,
    measuredDistanceKm: entry.measuredDistanceKm,
    distanceCalculationMethod: entry.distanceCalculationMethod,
    distanceAdjustmentKm: entry.distanceAdjustmentKm,
    appliedAdditionalPercentage: entry.appliedAdditionalPercentage,
    configVersion: entry.configVersion,
  };
}

export async function getQuoteFromCache(
  cacheKey: string,
  ttlMs = DEFAULT_QUOTE_TTL_MS,
): Promise<FetchDeliveryQuoteResponse | null> {
  // L1: Memoria
  const memHit = deliveryQuoteMemoryCache.get(cacheKey, ttlMs);
  if (memHit) {
    return toResponse(memHit);
  }

  // L2: Dexie
  const dbHit = await db.deliveryQuotes.get(cacheKey);
  if (!dbHit) {
    return null;
  }

  if (deliveryQuoteMemoryCache.isExpired(dbHit, ttlMs)) {
    await db.deliveryQuotes.delete(cacheKey);
    return null;
  }

  deliveryQuoteMemoryCache.set(dbHit);
  return toResponse(dbHit);
}

export async function saveQuoteToCache(
  cacheKey: string,
  quote: FetchDeliveryQuoteResponse,
): Promise<LocalDeliveryQuote> {
  const entry: LocalDeliveryQuote = {
    cacheKey,
    price: quote.price,
    basePrice: quote.basePrice,
    distanceKm: quote.distanceKm,
    measuredDistanceKm: quote.measuredDistanceKm,
    distanceCalculationMethod: quote.distanceCalculationMethod,
    distanceAdjustmentKm: quote.distanceAdjustmentKm,
    appliedAdditionalPercentage: quote.appliedAdditionalPercentage,
    configVersion: quote.configVersion,
    cachedAt: Date.now(),
  };

  deliveryQuoteMemoryCache.set(entry);
  await db.deliveryQuotes.put(entry);

  return entry;
}