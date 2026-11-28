import { CreateLogisticsNodeDto, LogisticsNode, UpdateLogisticsNodeDto } from "@/features/logistics-nodes/types/logistics-node";
import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/apiFetch";


export async function logisticsNodesApiCreate(
  payload: CreateLogisticsNodeDto
): Promise<LogisticsNode | null> {
  const body: CreateLogisticsNodeDto = {
    name: payload.name.trim().slice(0, 100),
    code: payload.code.trim().toUpperCase().slice(0, 50),
    polygon: payload.polygon,
    ...(payload.description?.trim()
      ? { description: payload.description.trim().slice(0, 500) }
      : {}),
    ...(typeof payload.isActive === "boolean"
      ? { isActive: payload.isActive }
      : {}),
  };

  return await apiPost<LogisticsNode>("/logistics-nodes", body);
}

export async function logisticsNodesApiGetAll(): Promise<LogisticsNode[]> {
  const response = await apiGet<LogisticsNode[]>("/logistics-nodes");
  return Array.isArray(response) ? response : [];
}


export async function logisticsNodesApiUpdate(
  id: string,
  payload: UpdateLogisticsNodeDto
): Promise<LogisticsNode | null> {
  const body: UpdateLogisticsNodeDto = {
    ...(payload.name !== undefined
      ? { name: payload.name.trim().slice(0, 100) }
      : {}),
    ...(payload.code !== undefined
      ? { code: payload.code.trim().toUpperCase().slice(0, 50) }
      : {}),
    ...(payload.description !== undefined
      ? {
          description: payload.description.trim()
            ? payload.description.trim().slice(0, 500)
            : undefined,
        }
      : {}),
    ...(payload.polygon !== undefined ? { polygon: payload.polygon } : {}),
    ...(typeof payload.isActive === "boolean"
      ? { isActive: payload.isActive }
      : {}),
  };

  return apiPatch<LogisticsNode>(`/logistics-nodes/${id}`, body);
}

export async function logisticsNodesApiDelete(id: string): Promise<void> {
  await apiDelete<void>(`/logistics-nodes/${id}`);
}