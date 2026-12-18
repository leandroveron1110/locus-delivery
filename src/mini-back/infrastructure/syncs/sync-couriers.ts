import { courierRepository } from "../dexie/repository/courier.repository";
import { fetchCouriers } from "../network/courier-api";

export async function syncCouriers(deliveryCompanyId?: string) {
  const response = await fetchCouriers(deliveryCompanyId);

  if (!response) {
    throw new Error("No se pudieron obtener los cadetes");
  }

  if (deliveryCompanyId) {
    return courierRepository.replaceByCompany(deliveryCompanyId, response);
  }

  await courierRepository.saveMany(response);
  return response;
}