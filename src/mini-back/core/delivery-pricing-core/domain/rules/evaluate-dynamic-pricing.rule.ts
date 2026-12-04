import type { DynamicPricingConfig } from "../types/pricing-config";
import type { PricingConditions } from "../types/pricing-conditions";

export interface DynamicPricingResult {
  finalPrice: number;
  demandPercentage: number;
  weatherPercentage: number;
  appliedAdditionalPercentage: number;
}

export function evaluateDynamicPricing(
  basePrice: number,
  conditions: PricingConditions,
  config: DynamicPricingConfig,
): DynamicPricingResult {
  if (conditions.serviceSuspended) {
    throw new Error("El servicio de delivery se encuentra suspendido");
  }

  if (
    !Object.prototype.hasOwnProperty.call(
      config.demand,
      conditions.demandLevel,
    ) ||
    !Object.prototype.hasOwnProperty.call(
      config.weather,
      conditions.weatherLevel,
    )
  ) {
    throw new Error("Las condiciones de demanda o clima no son válidas");
  }

  const demandPercentage = config.demand[conditions.demandLevel];

  const weatherPercentage = config.weather[conditions.weatherLevel];

  const appliedAdditionalPercentage = Math.min(
    demandPercentage + weatherPercentage,
    config.maxAdditionalPercentage,
  );

  const calculatedPrice = basePrice * (1 + appliedAdditionalPercentage / 100);

  const finalPrice =
    Math.round(calculatedPrice / config.roundingUnit) * config.roundingUnit;

  if (!Number.isFinite(finalPrice) || finalPrice <= 0) {
    throw new Error("Error al calcular el precio dinámico");
  }

  return {
    finalPrice,
    demandPercentage,
    weatherPercentage,
    appliedAdditionalPercentage,
  };
}
