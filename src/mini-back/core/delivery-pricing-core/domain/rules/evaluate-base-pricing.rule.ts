import type { DynamicPricingConfig } from "../types/pricing-config";

export function evaluateBasePricing(
  distanceKm: number,
  config: DynamicPricingConfig,
): number {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new Error("Distancia inválida para calcular el envío");
  }

  if (distanceKm <= config.baseDistanceKm) {
    return config.basePrice;
  }

  let currentPrice = config.basePrice;
  let currentDistance = config.baseDistanceKm;

  for (const segment of config.segments) {
    const segmentEnd = segment.untilKm ?? Infinity;

    const distanceInSegment =
      Math.min(distanceKm, segmentEnd) - currentDistance;

    if (distanceInSegment <= 0) {
      continue;
    }

    const pricePerKm = segment.incrementPrice / segment.incrementKm;

    currentPrice += distanceInSegment * pricePerKm;

    currentDistance = Math.min(distanceKm, segmentEnd);

    if (distanceKm <= segmentEnd) {
      break;
    }
  }

  if (
    !Number.isFinite(currentPrice) ||
    currentPrice <= 0 ||
    currentDistance < distanceKm
  ) {
    throw new Error("Error al calcular la tarifa por kilometraje");
  }

  return currentPrice;
}
