
import type {
  LogisticsOriginSource,
} from "../domain/models/logistics-origin.model";

export interface CreateLogisticsOriginInput {
  idTemp: string;
  deliveryCompanyId: string;
  businessId?: string | null;

  source: LogisticsOriginSource;

  name: string;
  phone?: string | null;

  address: string;
  latitude: number;
  longitude: number;

  nodeId?: string | null;
  defaultNotes?: string | null;
}
