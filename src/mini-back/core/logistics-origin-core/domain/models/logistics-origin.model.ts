
export type LogisticsOriginSource =
  | "LOGISTICS_PANEL"
  | "BUSINESS_PANEL";

export interface LogisticsOrigin {
  id: string | null;
  idTemp: string;
  deliveryCompanyId: string;
  businessId: string | null;

  source: LogisticsOriginSource;

  name: string;
  phone: string | null;

  address: string;
  latitude: number;
  longitude: number;

  nodeId: string | null;
  defaultNotes: string | null;
}
