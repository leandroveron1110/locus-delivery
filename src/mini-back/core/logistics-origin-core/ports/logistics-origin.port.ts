import { LogisticsOrigin } from "../domain/models/logistics-origin.model";

export interface LogisticsOriginPort {
  create(origin: LogisticsOrigin): Promise<LogisticsOrigin>;
}
