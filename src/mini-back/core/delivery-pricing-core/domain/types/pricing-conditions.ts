import type { DemandLevel, WeatherLevel } from "./pricing-config";

export interface PricingConditions {
  demandLevel: DemandLevel;
  weatherLevel: WeatherLevel;
  serviceSuspended: boolean;
}
