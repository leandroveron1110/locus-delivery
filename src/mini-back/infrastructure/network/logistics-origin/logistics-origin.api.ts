import { apiPost } from "@/lib/apiFetch";

export interface CreateLogisticsOriginPayload {
  businessId?: string | null;
  deliveryCompanyId: string;
  name: string;
  phone?: string | null;
  address: string;
  latitude: number;
  longitude: number;
  nodeId: string | null;
  defaultNotes?: string | null;
}

export async function fetchCreateLogisticsOrigin(
  data: CreateLogisticsOriginPayload,
) {
  return await apiPost<{
    name: string;
    deliveryCompanyId: string;
    businessId: string | null;
    nodeId: string | null;
    address: string;
    id: string;
    createdAt: Date;
    updatedAt: Date;
    phone: string | null;
    latitude: number;
    longitude: number;
    defaultNotes: string | null;
    isActive: boolean;
  }>("/logistics-origin", data);
}
