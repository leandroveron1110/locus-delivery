import type { DynamicPricingConfig } from "../domain/types/pricing-config";
import type { PricingConditions } from "../domain/types/pricing-conditions";

export interface CalculateDeliveryPriceInput {
  distanceKm: number;
  config: DynamicPricingConfig;
  conditions: PricingConditions;
}