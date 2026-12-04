import type { CalculateDeliveryPriceInput } from "../inputs/calculate-delivery-price.input";
import type { PricingResult } from "../domain/types/pricing-result";

import { evaluateBasePricing } from "../domain/rules/evaluate-base-pricing.rule";
import { evaluateDynamicPricing } from "../domain/rules/evaluate-dynamic-pricing.rule";

export class CalculateDeliveryPriceService {
  execute(input: CalculateDeliveryPriceInput): PricingResult {
    const { distanceKm, config, conditions } = input;

    this.validateInput(input);

    const basePrice = evaluateBasePricing(distanceKm, config);

    const dynamicPricing = evaluateDynamicPricing(
      basePrice,
      conditions,
      config,
    );

    return {
      price: dynamicPricing.finalPrice,
      basePrice,

      distanceKm,

      demandPercentage: dynamicPricing.demandPercentage,
      weatherPercentage: dynamicPricing.weatherPercentage,

      appliedAdditionalPercentage: dynamicPricing.appliedAdditionalPercentage,

      configVersion: config.version,

      calculatedAt: new Date(),
    };
  }

  private validateInput(input: CalculateDeliveryPriceInput): void {
    const { distanceKm, config, conditions } = input;

    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      throw new Error("La distancia debe ser un número válido");
    }

    if (
      !config ||
      !config.version ||
      !Number.isFinite(config.baseDistanceKm) ||
      config.baseDistanceKm < 0 ||
      !Number.isFinite(config.basePrice) ||
      config.basePrice <= 0 ||
      !Number.isFinite(config.maxAdditionalPercentage) ||
      config.maxAdditionalPercentage < 0 ||
      !Number.isFinite(config.roundingUnit) ||
      config.roundingUnit <= 0 ||
      !Array.isArray(config.segments) ||
      config.segments.length === 0 ||
      !config.demand ||
      !config.weather
    ) {
      throw new Error("Configuración tarifaria inválida");
    }

    let previousLimit = config.baseDistanceKm;

    for (let i = 0; i < config.segments.length; i++) {
      const segment = config.segments[i];

      if (
        !Number.isFinite(segment.incrementKm) ||
        segment.incrementKm <= 0 ||
        !Number.isFinite(segment.incrementPrice) ||
        segment.incrementPrice < 0
      ) {
        throw new Error("Configuración de tramo tarifario inválida");
      }

      if (segment.untilKm !== null) {
        if (
          !Number.isFinite(segment.untilKm) ||
          segment.untilKm <= previousLimit
        ) {
          throw new Error("Los límites de los tramos deben ser crecientes");
        }

        previousLimit = segment.untilKm;
      } else if (i !== config.segments.length - 1) {
        throw new Error("El tramo ilimitado debe ser el último");
      }
    }

    if (config.segments[config.segments.length - 1].untilKm !== null) {
      throw new Error("La configuración debe terminar con un tramo ilimitado");
    }

    const demandLevels = ["NORMAL", "ELEVATED", "HIGH", "CRITICAL"] as const;

    const weatherLevels = ["NORMAL", "ADVERSE", "VERY_ADVERSE"] as const;

    for (const level of demandLevels) {
      const percentage = config.demand[level];

      if (!Number.isFinite(percentage) || percentage < 0) {
        throw new Error("Configuración de demanda inválida");
      }
    }

    for (const level of weatherLevels) {
      const percentage = config.weather[level];

      if (!Number.isFinite(percentage) || percentage < 0) {
        throw new Error("Configuración climática inválida");
      }
    }

    if (!conditions || typeof conditions.serviceSuspended !== "boolean") {
      throw new Error("Condiciones tarifarias inválidas");
    }
  }
}
