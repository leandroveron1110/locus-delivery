import type { CreateLogisticsOriginInput } from "../../inputs/create-logistics-origin.input";

export type LogisticsOriginCreationError =
  | "INVALID_DELIVERY_COMPANY"
  | "INVALID_BUSINESS"
  | "INVALID_SOURCE"
  | "BUSINESS_REQUIRED"
  | "INVALID_NAME"
  | "INVALID_PHONE"
  | "INVALID_ADDRESS"
  | "INVALID_LATITUDE"
  | "INVALID_LONGITUDE";

export function validateLogisticsOriginCreation(
  input: CreateLogisticsOriginInput,
): LogisticsOriginCreationError[] {
  const errors: LogisticsOriginCreationError[] = [];

  // Empresa logística obligatoria.
  if (
    typeof input.deliveryCompanyId !== "string" ||
    !input.deliveryCompanyId.trim()
  ) {
    errors.push("INVALID_DELIVERY_COMPANY");
  }

  // Comercio opcional.
  if (
    input.businessId !== undefined &&
    input.businessId !== null &&
    (typeof input.businessId !== "string" || !input.businessId.trim())
  ) {
    errors.push("INVALID_BUSINESS");
  }

  // Origen permitido.
  if (input.source !== "LOGISTICS_PANEL" && input.source !== "BUSINESS_PANEL") {
    errors.push("INVALID_SOURCE");
  }

  // Un origen creado desde Business debe pertenecer
  // obligatoriamente a un comercio.
  if (
    input.source === "BUSINESS_PANEL" &&
    (typeof input.businessId !== "string" || !input.businessId.trim())
  ) {
    errors.push("BUSINESS_REQUIRED");
  }

  // Nombre obligatorio.
  if (typeof input.name !== "string" || !input.name.trim()) {
    errors.push("INVALID_NAME");
  }

  // Teléfono opcional, pero si existe no puede
  // contener únicamente espacios.
  if (
    input.phone !== undefined &&
    input.phone !== null &&
    (typeof input.phone !== "string" || !input.phone.trim())
  ) {
    errors.push("INVALID_PHONE");
  }

  // Dirección obligatoria.
  if (typeof input.address !== "string" || !input.address.trim()) {
    errors.push("INVALID_ADDRESS");
  }

  // Coordenadas geográficas válidas.
  if (
    typeof input.latitude !== "number" ||
    !Number.isFinite(input.latitude) ||
    input.latitude < -90 ||
    input.latitude > 90
  ) {
    errors.push("INVALID_LATITUDE");
  }

  if (
    typeof input.longitude !== "number" ||
    !Number.isFinite(input.longitude) ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    errors.push("INVALID_LONGITUDE");
  }

  return errors;
}
