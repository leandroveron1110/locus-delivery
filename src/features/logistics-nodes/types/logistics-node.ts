export interface LogisticsNode {
  id: string;
  name: string;
  code: string;
  description: string | null;
  polygon: GeoJSON.Polygon;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type EditorMode = "create" | "edit" | null;

export interface LogisticsNodeFormMode {
  mode: EditorMode;
}

export interface CreateLogisticsNodeDto {
  name: string;
  code: string;
  description?: string;
  polygon: GeoJSON.Polygon;
  isActive?: boolean;
}

export type UpdateLogisticsNodeDto = Partial<CreateLogisticsNodeDto>;

export interface DrawnFeature {
  type: "Feature";
  properties: Record<string, unknown>;
  geometry: GeoJSON.Polygon;
}