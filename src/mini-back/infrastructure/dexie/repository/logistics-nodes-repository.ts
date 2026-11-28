import { db } from "../db";
import { LocalLogisticsNode } from "../schemas/local-logistics-nodes";

export class LogisticsNodesLocal {
  async getAll(): Promise<LocalLogisticsNode[]> {
    return db.logisticsNodes.toArray();
  }

  async count(): Promise<number> {
    return db.logisticsNodes.count();
  }

  async replaceAll(nodes: LocalLogisticsNode[]): Promise<void> {
    await db.transaction("rw", db.logisticsNodes, async () => {
      await db.logisticsNodes.clear();
      if (nodes.length > 0) {
        await db.logisticsNodes.bulkPut(nodes);
      }
    });
  }

  async upsert(node: LocalLogisticsNode): Promise<void> {
    await db.logisticsNodes.put(node);
  }

  async remove(id: string): Promise<void> {
    await db.logisticsNodes.delete(id);
  }
}

export const logisticsNodesLocal = new LogisticsNodesLocal()
