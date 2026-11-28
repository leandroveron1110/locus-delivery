
import {
  logisticsNodesApiCreate,
  logisticsNodesApiDelete,
  logisticsNodesApiGetAll,
  logisticsNodesApiUpdate,
} from "@/mini-back/infrastructure/network/logisics-nodes/logistics-nodes-api";
import { logisticsNodesLocal } from "../repository/logistics-nodes-repository";
import { CreateLogisticsNodeDto, LogisticsNode, UpdateLogisticsNodeDto } from "@/features/logistics-nodes/types/logistics-node";

export async function syncLogisticsNodesFromServer(): Promise<LogisticsNode[]> {
  const serverNodes = await logisticsNodesApiGetAll();
  await logisticsNodesLocal.replaceAll(serverNodes);
  return serverNodes;
}

export async function getLogisticsNodesLocalFirst(): Promise<LogisticsNode[]> {
  const localNodes = await logisticsNodesLocal.getAll();
  if (localNodes.length > 0) {
    return localNodes;
  }
  return syncLogisticsNodesFromServer();
}

export async function createLogisticsNodeWithCache(
  payload: CreateLogisticsNodeDto
): Promise<LogisticsNode | null> {
  const created = await logisticsNodesApiCreate(payload);
  if(created) {
      await logisticsNodesLocal.upsert(created);

  }
  return created;
}

export async function updateLogisticsNodeWithCache(
  id: string,
  payload: UpdateLogisticsNodeDto
): Promise<LogisticsNode | null> {
  const updated = await logisticsNodesApiUpdate(id, payload);
  if(updated) {
      await logisticsNodesLocal.upsert(updated);
  }
  return updated;
}

export async function deleteLogisticsNodeWithCache(id: string): Promise<void> {
  await logisticsNodesApiDelete(id);
  await logisticsNodesLocal.remove(id);
}