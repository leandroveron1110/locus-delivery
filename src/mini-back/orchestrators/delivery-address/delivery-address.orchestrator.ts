import { deliveryAddressRepository } from "@/mini-back/infrastructure/dexie/repository/delivery-address.repository";
import { LocalDeliveryAddress } from "@/mini-back/infrastructure/dexie/schemas/local-delivery-address";
import { EsriProvider } from "leaflet-geosearch";

export interface DeliveryCoordinates {
  latitude: number;
  longitude: number;
}

export type DeliveryAddressSource = "ESRI" | "MANUAL";

export type ResolveDeliveryAddressResult =
  | {
      success: true;
      coordinates: DeliveryCoordinates;
      source: "LOCAL" | "ESRI";
    }
  | {
      success: false;
      reason: "EMPTY" | "NOT_FOUND" | "ERROR";
    };

// Límites de Concepción del Uruguay
const CDU_BOUNDS = {
  minLat: -32.545,
  maxLat: -32.425,
  minLon: -58.32,
  maxLon: -58.175,
};

export function isDeliveryCoordinatesInsideCdu(
  latitude: number,
  longitude: number
): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= CDU_BOUNDS.minLat &&
    latitude <= CDU_BOUNDS.maxLat &&
    longitude >= CDU_BOUNDS.minLon &&
    longitude <= CDU_BOUNDS.maxLon
  );
}

function normalizeAddress(address: string): string {
  return address
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(
      /concepcion del uruguay|entre rios|argentina/gi,
      ""
    )
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function createAddressKey(address: string): string {
  return `${normalizeAddress(address)}|concepcion del uruguay|entre rios|argentina`;
}

function cleanAddress(address: string): string {
  return address
    .replace(
      /concepción del uruguay|concepcion del uruguay|entre ríos|entre rios|argentina/gi,
      ""
    )
    .replace(/,\s*$/, "")
    .trim();
}

const provider = new EsriProvider({
  params: {
    searchExtent: JSON.stringify({
      xmin: CDU_BOUNDS.minLon,
      ymin: CDU_BOUNDS.minLat,
      xmax: CDU_BOUNDS.maxLon,
      ymax: CDU_BOUNDS.maxLat,
      spatialReference: { wkid: 4326 },
    }),
  },
});

/**
 * Resuelve una dirección:
 * 1. Busca una ubicación previamente verificada en Dexie.
 * 2. Si no existe, consulta Esri.
 *
 * No persiste automáticamente los resultados de Esri.
 */
export async function resolveDeliveryAddress(
  rawAddress: string
): Promise<ResolveDeliveryAddressResult> {
  const address = rawAddress.trim();

  if (!address) {
    return {
      success: false,
      reason: "EMPTY",
    };
  }

  try {
    const addressKey = createAddressKey(address);

    const cachedAddress =
      await deliveryAddressRepository.getByAddressKey(addressKey);

    if (cachedAddress) {
      return {
        success: true,
        coordinates: {
          latitude: cachedAddress.latitude,
          longitude: cachedAddress.longitude,
        },
        source: "LOCAL",
      };
    }

    const clean = cleanAddress(address);
    const query = `${clean || address}, Concepción del Uruguay, Entre Ríos, Argentina`;

    const response = await provider.search({ query });

    const match = (response ?? []).find((item) => {
      const latitude = Number(item.y);
      const longitude = Number(item.x);

      return (
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        isDeliveryCoordinatesInsideCdu(latitude, longitude)
      );
    });

    if (!match) {
      return {
        success: false,
        reason: "NOT_FOUND",
      };
    }

    return {
      success: true,
      coordinates: {
        latitude: Number(match.y),
        longitude: Number(match.x),
      },
      source: "ESRI",
    };
  } catch {
    return {
      success: false,
      reason: "ERROR",
    };
  }
}

/**
 * Persiste una dirección cuando el operador confirma su ubicación.
 * Si ya existe, actualiza sus coordenadas sin duplicar el registro.
 */
export async function saveVerifiedDeliveryAddress(
  rawAddress: string,
  coordinates: DeliveryCoordinates,
  source: DeliveryAddressSource
): Promise<void> {
  const address = rawAddress.trim();

  if (!address) {
    throw new Error("La dirección no puede estar vacía.");
  }

  if (
    !Number.isFinite(coordinates.latitude) ||
    !Number.isFinite(coordinates.longitude) ||
    !isDeliveryCoordinatesInsideCdu(coordinates.latitude, coordinates.longitude)
  ) {
    throw new Error("Las coordenadas no son válidas para Concepción del Uruguay.");
  }

  const addressKey = createAddressKey(address);
  const existing =
    await deliveryAddressRepository.getByAddressKey(addressKey);

  const now = Date.now();

  const verifiedAddress: LocalDeliveryAddress = {
    id: existing?.id ?? crypto.randomUUID(),
    addressKey,
    address,
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    source,
    manuallyAdjusted: source === "MANUAL",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await deliveryAddressRepository.save(verifiedAddress);
}