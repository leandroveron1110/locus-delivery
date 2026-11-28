import {
  LogisticsOriginService,
  type CreateLogisticsOriginInput,
  type CreateLogisticsOriginResult,
} from "@/mini-back/core/logistics-origin-core/public";
import { LogisticsOriginRepository } from "@/mini-back/infrastructure/dexie/repository/LogisticsOriginRepository";

export class LogisticsOriginOrchestrator {
  constructor(
    private readonly logisticsOriginService: LogisticsOriginService,
  ) {}

  async createLogisticsOrigin(
    input: CreateLogisticsOriginInput,
  ): Promise<CreateLogisticsOriginResult> {
    const result = await this.logisticsOriginService.create(input);

    if (!result.success) {
      return result;
    }

    const signal = result.signal;

    // Acá podremos coordinar otras capacidades
    // cuando crear un origen lo requiera.

    return {
      success: true,
      signal,
    };
  }
}

export const logisticsOriginOrchestrator = new LogisticsOriginOrchestrator(
  new LogisticsOriginService(new LogisticsOriginRepository()),
);
