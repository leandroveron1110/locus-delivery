import { apiGet, apiPost } from "@/lib/apiFetch";
import { LocalLogisticsOrigin } from "../../dexie/schemas/local-logistics-origin";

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

export interface LogisticsOriginAccountResponse {
  id: string;
  isActive: boolean;
  username: string;
}

export interface LogisticsOriginResponse {
  id: string;
  businessId: string | null;
  deliveryCompanyId: string;

  name: string;
  phone: string | null;

  address: string;
  latitude: number;
  longitude: number;

  defaultNotes: string | null;

  isActive: boolean;

  createdAt: string;
  updatedAt: string;

  logisticsNodeId: string;

  account: LogisticsOriginAccountResponse | null;
}



export async function fetchAllLogisticsOrigin() {
  return await apiGet<LogisticsOriginResponse[]>(`/logistics-origin`);
}


export function mapRemoteLogisticsOrigin(
  remote: LogisticsOriginResponse,
  idTemp?: string
): LocalLogisticsOrigin {
  return {
    idTemp: idTemp ?? remote.id,
    id: remote.id,

    deliveryCompanyId: remote.deliveryCompanyId,
    businessId: remote.businessId,

    source: remote.businessId
      ? "BUSINESS_PANEL"
      : "LOGISTICS_PANEL",

    syncStatus: "SYNCED",

    name: remote.name,
    phone: remote.phone,

    address: remote.address,
    latitude: remote.latitude,
    longitude: remote.longitude,

    defaultNotes: remote.defaultNotes,

    nodeId: remote.logisticsNodeId,

    isActive: remote.isActive,

    createdAt: new Date(remote.createdAt),
    updatedAt: new Date(remote.updatedAt),

    lastSyncAt: new Date(),
    syncError: null,
  };
}