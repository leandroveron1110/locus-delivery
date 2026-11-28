export interface LocalLogisticsNode {
  id: string;
  name: string;
  code: string;
  description: string | null;
  polygon: GeoJSON.Polygon;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export const LOGISTICS_NODE_STORE = "id, code, isActive, updatedAt";