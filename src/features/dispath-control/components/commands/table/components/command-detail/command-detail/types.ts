import type { DeliveryCommandListItem } from "@/features/dispath-control/types";

export interface CourierOption {
  id: string;
  number?: number | null;
  name: string;
  phone?: string | null;
}

export interface UpdateCommandLogisticsPayload {
  commandId: string;
  stopId?: string | null;
  destinationAddress?: string;
  distanceKm?: number | null;
  quotedCost?: number | null;
  commandNotes?: string | null;
}

export interface DeliveryCommandDetailProps {
  item: DeliveryCommandListItem | null;
  open: boolean;
  deliveryCompanyId: string | null;
  couriers?: CourierOption[];
  onClose: () => void;
  onAccept?: (commandId: string) => void | Promise<void>;
  onReject?: (commandId: string) => void | Promise<void>;
  onCancel?: (commandId: string, reason?: string) => void | Promise<void>;
  onAssignCourier?: (
    commandId: string,
    courierId: string,
    stopId?: string | null,
  ) => void | Promise<void>;
  onReassign?: (
    commandId: string,
    stopId?: string | null,
  ) => void | Promise<void>;
  onSaveLogistics?: (
    payload: UpdateCommandLogisticsPayload,
  ) => void | Promise<void>;
}

export interface LogisticsFormValues {
  address: string;
  distanceKm: string;
  quotedCost: string;
  commandNotes: string;
}

export interface DestinationCoordinates {
  latitude: number;
  longitude: number;
}

export interface DestinationSectionProps {
  item: DeliveryCommandListItem;
  address: string;
  distanceKm: string;
  quotedCost: string;
  commandNotes: string;
  deliveryCompanyId: string | null;
  hasChanges: boolean;
  validationError: string;
  location: DestinationCoordinates | null;
  paymentAmount: string;
  onPaymentAmountChange: (value: string) => void;
  onLocationFound: (location: DestinationCoordinates | null) => void;
  onSaveLogistics?: (payload: UpdateCommandLogisticsPayload) => void | Promise<void>;
  onAddressChange: (value: string) => void;
  onDistanceChange: (value: string) => void;
  onQuotedCostChange: (value: string) => void;
  onNotesChange: (value: string) => void;
  onReset: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLFormElement>) => void;
  addressInputRef: React.RefObject<HTMLInputElement | null>;
}
