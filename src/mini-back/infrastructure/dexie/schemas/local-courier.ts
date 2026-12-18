import { CourierStatus, VehicleType } from "../../network/courier-api";


export interface LocalCourier {
  id: string;
  deliveryCompanyId: string;

  courierNumber: number;
  dni: string;
  fullName: string;
  phone: string | null;

  vehicleType: VehicleType;
  status: CourierStatus;
  isAvailable: boolean;

  currentNodeId: string | null;
  lastSeenAt: string | null;

  createdAt: string;
  updatedAt: string;

  cachedAt: number;
}
export const COURIER_STORE = [
  "id",
  "deliveryCompanyId",
  "courierNumber",
  "dni",
  "status",
  "isAvailable",
  "currentNodeId",
  "lastSeenAt",
].join(",");
