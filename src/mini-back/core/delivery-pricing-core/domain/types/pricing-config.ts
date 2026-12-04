export type DemandLevel =
  | "NORMAL"
  | "ELEVATED"
  | "HIGH"
  | "CRITICAL";

export type WeatherLevel =
  | "NORMAL"
  | "ADVERSE"
  | "VERY_ADVERSE";

export interface PricingSegment {
  untilKm: number | null;
  incrementKm: number;
  incrementPrice: number;
}

export interface DynamicPricingConfig {
  version: string;

  baseDistanceKm: number;
  basePrice: number;

  segments: PricingSegment[];

  demand: Record<DemandLevel, number>;
  weather: Record<WeatherLevel, number>;

  maxAdditionalPercentage: number;
  roundingUnit: number;
}

export const DEFAULT_PRICING_CONFIG: DynamicPricingConfig = {
  version: "1.2.0",

  baseDistanceKm: 0.5,
  basePrice: 1500,

  segments: [
    {
      untilKm: 1.5,
      incrementKm: 0.5,
      incrementPrice: 300,
    },
    {
      untilKm: 2,
      incrementKm: 0.5,
      incrementPrice: 400,
    },
    {
      untilKm: 5,
      incrementKm: 0.5,
      incrementPrice: 400,
    },
    {
      untilKm: null,
      incrementKm: 0.5,
      incrementPrice: 500,
    },
  ],

  demand: {
    NORMAL: 0,
    ELEVATED: 15,
    HIGH: 30,
    CRITICAL: 50,
  },

  weather: {
    NORMAL: 0,
    ADVERSE: 15,
    VERY_ADVERSE: 30,
  },

  maxAdditionalPercentage: 80,
  roundingUnit: 50,
};