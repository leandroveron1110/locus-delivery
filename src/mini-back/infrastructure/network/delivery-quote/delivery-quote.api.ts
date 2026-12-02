import { DestinationCoordinates } from "@/features/dispath-control/components/commands/table/components/command-detail/command-detail/types";
import { apiPost } from "@/lib/apiFetch";

export type DemandLevel = "NORMAL" | "ELEVATED" | "HIGH" | "CRITICAL";
export type WeatherLevel = "NORMAL" | "ADVERSE" | "VERY_ADVERSE";
export type DistanceCalculationMethod = "OSRM" | "HAVERSINE";

export interface PricingConditionsInput {
  demandLevel?: DemandLevel;
  weatherLevel?: WeatherLevel;
  serviceSuspended?: boolean;
}

export interface FetchDeliveryQuoteRequest {
  businessId?: string;
  storeAddressId?: string;
  origin?: DestinationCoordinates | null;
  destination: DestinationCoordinates;
  conditions?: PricingConditionsInput;
}

export interface FetchDeliveryQuoteResponse {
  price: number;
  basePrice: number;
  distanceKm: number;
  measuredDistanceKm: number;
  distanceCalculationMethod: DistanceCalculationMethod;
  distanceAdjustmentKm: number;
  appliedAdditionalPercentage: number;
  configVersion?: string;
}

const DEFAULT_CONDITIONS: Required<PricingConditionsInput> = {
  demandLevel: "NORMAL",
  weatherLevel: "NORMAL",
  serviceSuspended: false,
};

export async function fetchDeliveryQuoteFromApi(
  req: FetchDeliveryQuoteRequest,
  signal?: AbortSignal,
): Promise<FetchDeliveryQuoteResponse> {
  const conditions = {
    ...DEFAULT_CONDITIONS,
    ...req.conditions,
  };

  const result = await apiPost<FetchDeliveryQuoteResponse>(
    "/delivery-zones/calculate-distance",
    {
      businessId: req.businessId,
      storeAddressId: req.storeAddressId,
      originLat: req.origin?.latitude,
      originLng: req.origin?.longitude,
      destinationLat: req.destination.latitude,
      destinationLng: req.destination.longitude,
      clientLat: req.destination.latitude,
      clientLng: req.destination.longitude,
      conditions,
    },
  );

  if (!result) {
    const msg = "No se pudo cotizar el envío.";
    throw new Error(msg);
  }

  const data = result;
  return {
    price: Number(data.price),
    basePrice: Number(data.basePrice ?? data.price),
    distanceKm: Number(data.distanceKm),
    measuredDistanceKm: Number(data.measuredDistanceKm ?? data.distanceKm),
    distanceCalculationMethod:
      data.distanceCalculationMethod === "HAVERSINE" ? "HAVERSINE" : "OSRM",
    distanceAdjustmentKm: Number(data.distanceAdjustmentKm ?? 0),
    appliedAdditionalPercentage: Number(data.appliedAdditionalPercentage ?? 0),
    configVersion: data.configVersion,
  };
}
