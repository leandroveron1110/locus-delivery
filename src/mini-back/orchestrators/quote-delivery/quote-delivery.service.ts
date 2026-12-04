import {
  CalculateDeliveryPriceService,
  DEFAULT_PRICING_CONFIG,
} from "@/mini-back/core/delivery-pricing-core/public";
import { deliveryQuoteMemoryCache } from "@/mini-back/infrastructure/cache/delivery-quote.memory-cache";
import { deliveryQuoteRepository } from "@/mini-back/infrastructure/dexie/repository/delivery-quote.repository";
import type { LocalDeliveryQuote } from "@/mini-back/infrastructure/dexie/schemas/local-delivery-quote";
import { PricingConditions } from "@/mini-back/infrastructure/network/base-delivery-api";
import {
  fetchDeliveryQuoteFromApi,
  FetchDeliveryQuoteRequest,
} from "@/mini-back/infrastructure/network/delivery-quote/delivery-quote.api";

export interface QuoteDeliveryCommand extends FetchDeliveryQuoteRequest {
  configVersion?: string;
  ttlMs?: number;
}

export function buildDeliveryQuoteCacheKey(cmd: QuoteDeliveryCommand): string {
  const demand = cmd.conditions?.demandLevel ?? "NORMAL";
  const weather = cmd.conditions?.weatherLevel ?? "NORMAL";
  const suspended = cmd.conditions?.serviceSuspended ?? false;

  const destKey = `${cmd.destination.latitude.toFixed(6)},${cmd.destination.longitude.toFixed(6)}`;
  const originKey = `${cmd.origin.latitude.toFixed(6)},${cmd.origin.longitude.toFixed(6)}`;
  const versionKey = cmd.configVersion ?? "default";

  return `${originKey}->${destKey}|${demand}|${weather}|${suspended}|${versionKey}`;
}

export async function quoteDelivery(
  cmd: QuoteDeliveryCommand,
  //   signal?: AbortSignal,
): Promise<LocalDeliveryQuote> {
  const cacheKey = buildDeliveryQuoteCacheKey(cmd);

  // 1. Memoria
  const memHit = deliveryQuoteMemoryCache.get(cacheKey, cmd.ttlMs);
  if (memHit) {
    return memHit;
  }

  // 2. Dexie
  const dbHit = await deliveryQuoteRepository.getByKey(cacheKey);
  if (dbHit) {
    if (!deliveryQuoteMemoryCache.isExpired(dbHit, cmd.ttlMs)) {
      deliveryQuoteMemoryCache.set(dbHit);
      return dbHit;
    }
    await deliveryQuoteRepository.deleteByKey(cacheKey);
  }

  // 3. API
  const apiRes = await fetchDeliveryQuoteFromApi(cmd);

  const record: LocalDeliveryQuote = {
    cacheKey,
    price: apiRes.price,
    basePrice: apiRes.basePrice,
    distanceKm: apiRes.distanceKm,
    measuredDistanceKm: apiRes.measuredDistanceKm,
    distanceCalculationMethod: apiRes.distanceCalculationMethod,
    distanceAdjustmentKm: apiRes.distanceAdjustmentKm,
    appliedAdditionalPercentage: apiRes.appliedAdditionalPercentage,
    configVersion: apiRes.configVersion ?? cmd.configVersion,
    cachedAt: Date.now(),
  };

  // 4. Persistir en memoria y Dexie
  deliveryQuoteMemoryCache.set(record);
  await deliveryQuoteRepository.save(record);

  return record;
}

export function destinationDistance(distanceKm: number): number {
  const pricingCalculator = new CalculateDeliveryPriceService();

  const pricingConditions: PricingConditions = {
    demandLevel: "NORMAL",
    weatherLevel: "NORMAL",
    serviceSuspended: false,
  };

  const result = pricingCalculator.execute({
    distanceKm,
    config: DEFAULT_PRICING_CONFIG,
    conditions: pricingConditions,
  });
  return result.price;
}
