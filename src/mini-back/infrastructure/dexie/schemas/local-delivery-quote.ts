export interface LocalDeliveryQuote {
  /** Clave única: `${originKey}->${destKey}|${demand}|${weather}|${version}` */
  cacheKey: string;
  price: number;
  basePrice: number;
  distanceKm: number;
  measuredDistanceKm: number;
  distanceCalculationMethod: "OSRM" | "HAVERSINE";
  distanceAdjustmentKm: number;
  appliedAdditionalPercentage: number;
  configVersion?: string;
  cachedAt: number; // timestamp ms
}

// Primary key: cacheKey; índices útiles para limpieza o inspección
export const DELIVERY_QUOTE_STORE = "cacheKey, cachedAt, configVersion";