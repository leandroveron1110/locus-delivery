import type { LogisticsOrigin } from "../domain/models/logistics-origin.model";

import { validateLogisticsOriginCreation } from "../domain/rules/validate-logistics-origin-creation.rule";

import type { LogisticsOriginCreationError } from "../domain/rules/validate-logistics-origin-creation.rule";

import type { CreateLogisticsOriginInput } from "../inputs/create-logistics-origin.input";

import type { LogisticsOriginPort } from "../ports/logistics-origin.port";
import { LogisticsOriginCreatedSignal } from "../signals/logistics-origin-created.signal";

export type CreateLogisticsOriginResult =
  | {
      success: true;
      signal: LogisticsOriginCreatedSignal;
    }
  | {
      success: false;
      errors: LogisticsOriginCreationError[];
    };

export class LogisticsOriginService {
  constructor(private readonly port: LogisticsOriginPort) {}

  async create(
    input: CreateLogisticsOriginInput,
  ): Promise<CreateLogisticsOriginResult> {
    // 1. Validar invariantes del negocio.
    const errors = validateLogisticsOriginCreation(input);

    if (errors.length > 0) {
      return {
        success: false,
        errors,
      };
    }

    // 2. Construir el modelo de dominio.
    const origin: LogisticsOrigin = {
      idTemp: input.idTemp,
      id: null,
      deliveryCompanyId: input.deliveryCompanyId.trim(),
      businessId: input.businessId?.trim() || null,
      source: input.source,
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
      address: input.address.trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      nodeId: input.nodeId?.trim() || null,
      defaultNotes: input.defaultNotes?.trim() || null,
    };

    // 3. Persistir mediante el Port.
    const persistedOrigin = await this.port.create(origin);

    // 4. Emitir el hecho consumado.
    return {
      success: true,
      signal: new LogisticsOriginCreatedSignal(Object.freeze(persistedOrigin)),
    };
  }
}
