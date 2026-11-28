
import type {
  LogisticsOrigin,
} from "../domain/models/logistics-origin.model";

export class LogisticsOriginCreationValidatedSignal {
  readonly type = "LOGISTICS_ORIGIN_CREATION_VALIDATED";

  constructor(
    public readonly origin: Readonly<LogisticsOrigin>,
  ) {}
}


export class LogisticsOriginCreatedSignal {
  readonly type = "LOGISTICS_ORIGIN_CREATED";

  readonly origin: Readonly<LogisticsOrigin>;

  constructor(origin: LogisticsOrigin) {
    this.origin = Object.freeze({ ...origin });
    Object.freeze(this);
  }
}