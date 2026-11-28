export type LogisticsOriginSource = "LOGISTICS_PANEL" | "BUSINESS_PANEL";

export type LogisticsOriginSyncStatus = "PENDING" | "SYNCED" | "ERROR";

export interface LocalLogisticsOrigin {
  // Identificador local estable.
  idTemp: string;

  // Identificador del servidor.
  id: string | null;

  deliveryCompanyId: string;
  businessId: string | null;

  source: LogisticsOriginSource;
  syncStatus: LogisticsOriginSyncStatus;

  name: string;
  phone: string | null;

  address: string;
  latitude: number;
  longitude: number;

  defaultNotes: string | null;

  // Nodo geográfico al que pertenece el punto de retiro.
  nodeId: string | null;

  isActive: boolean;

  createdAt: Date;
  updatedAt: Date;

  // Información de sincronización.
  lastSyncAt: Date | null;
  syncError: string | null;
}

export const LOGISTICS_ORIGIN_STORE = `
  idTemp,
  id,
  deliveryCompanyId,
  businessId,
  source,
  syncStatus,
  isActive,
  nodeId,
  [deliveryCompanyId+isActive],
  [deliveryCompanyId+syncStatus],
  [deliveryCompanyId+businessId],
  [deliveryCompanyId+nodeId]
`;