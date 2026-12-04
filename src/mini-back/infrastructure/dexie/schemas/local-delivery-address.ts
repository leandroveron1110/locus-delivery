export interface LocalDeliveryAddress {
  id: string;
  addressKey: string;
  address: string;

  latitude: number;
  longitude: number;

  source: "ESRI" | "MANUAL";
  manuallyAdjusted: boolean;

  createdAt: number;
  updatedAt: number;
}

export const DELIVERY_ADDRESS_STORE =
  "id, &addressKey, updatedAt";