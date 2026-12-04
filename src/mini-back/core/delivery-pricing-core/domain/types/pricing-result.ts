export interface PricingResult {
  price: number;
  basePrice: number;

  distanceKm: number;

  demandPercentage: number;
  weatherPercentage: number;

  appliedAdditionalPercentage: number;

  configVersion: string;

  calculatedAt: Date;
}
