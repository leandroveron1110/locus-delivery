"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Save } from "lucide-react";
import { CANCELLABLE_STATUSES } from "./constants";
import { parseOptionalNonNegativeNumber } from "./utils";
import type {
  DeliveryCommandDetailProps,
  DestinationCoordinates,
  UpdateCommandLogisticsPayload,
} from "./types";
import { CommandHeader } from "./sections/CommandHeader";
import { CourierSection } from "./sections/CourierSection";
import { DestinationSection } from "./sections/DestinationSection";
import { TechnicalDetailsSection } from "./sections/TechnicalDetailsSection";
import { quoteDelivery } from "@/mini-back/orchestrators/quote-delivery/quote-delivery.service";

export type { UpdateCommandLogisticsPayload } from "./types";

export function DeliveryCommandDetailModal({
  item,
  open,
  couriers,
  deliveryCompanyId,
  onClose,
  onAccept,
  onReject,
  onCancel,
  onAssignCourier,
  onReassign,
  onSaveLogistics,
}: DeliveryCommandDetailProps) {
  const [address, setAddress] = useState("");
  const [distanceKm, setDistanceKm] = useState("");
  const [quotedCost, setQuotedCost] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [commandNotes, setCommandNotes] = useState("");

  const [editingCourier, setEditingCourier] = useState(false);
  const [selectedCourierId, setSelectedCourierId] = useState("");
  const [courierSearch, setCourierSearch] = useState("");

  const [cancelMode, setCancelMode] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [location, setLocation] = useState<DestinationCoordinates | null>(null);

  const addressInputRef = useRef<HTMLInputElement | null>(null);
  const courierSearchRef = useRef<HTMLInputElement | null>(null);
  const cancelInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!item) return;
    setAddress(item.destination?.address ?? "");
    setDistanceKm(item.distanceKm != null ? String(item.distanceKm) : "");
    setQuotedCost(item.quotedCost != null ? String(item.quotedCost) : "");
    setCommandNotes(item.commandNotes ?? "");
    setPaymentAmount(String(item.paymentAmount) ?? "");
    setEditingCourier(false);
    setSelectedCourierId("");
    setCourierSearch("");
    setCancelMode(false);
    setCancelReason("");
    setShowTechnicalDetails(false);
    setCopiedId(false);
    setValidationError("");
  }, [item]);

  useEffect(() => {
    if (!open || !item) return;
    const timer = window.setTimeout(() => addressInputRef.current?.focus(), 30);
    return () => window.clearTimeout(timer);
  }, [open, item]);

  useEffect(() => {
    if (!editingCourier) return;
    const timer = window.setTimeout(
      () => courierSearchRef.current?.focus(),
      20,
    );
    return () => window.clearTimeout(timer);
  }, [editingCourier]);

  const currentCourierId = item?.delivery?.courierId ?? null;

  const filteredCouriers = useMemo(() => {
    const q = courierSearch.trim().toLowerCase();
    return couriers.filter((courier) => {
      if (!q) return true;
      const numMatch =
        courier.number != null && String(courier.number).includes(q);
      const nameMatch = courier.name.toLowerCase().includes(q);
      const phoneMatch = (courier.phone ?? "").toLowerCase().includes(q);
      return numMatch || nameMatch || phoneMatch;
    });
  }, [couriers, courierSearch]);

  useEffect(() => {
    if (!editingCourier) return;
    const candidates = filteredCouriers.filter(
      (courier) => courier.id !== currentCourierId,
    );
    if (!candidates.some((courier) => courier.id === selectedCourierId)) {
      setSelectedCourierId(candidates[0]?.id ?? filteredCouriers[0]?.id ?? "");
    }
  }, [editingCourier, filteredCouriers, currentCourierId, selectedCourierId]);

  const hasChanges = useMemo(() => {
    if (!item) return false;
    return (
      address !== (item.destination?.address ?? "") ||
      distanceKm !== (item.distanceKm != null ? String(item.distanceKm) : "") ||
      quotedCost !== (item.quotedCost != null ? String(item.quotedCost) : "") ||
      commandNotes !== (item.commandNotes ?? "")
    );
  }, [item, address, distanceKm, quotedCost, commandNotes]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (cancelMode) {
        setCancelMode(false);
        return;
      }
      if (editingCourier) {
        setEditingCourier(false);
        return;
      }
      onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, cancelMode, editingCourier]);

  const handleCopy = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(item.commandId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 1200);
    } catch {
      // Sin acceso al portapapeles.
    }
  };

  const submitLogistics = async () => {
    if (!item || !onSaveLogistics) return;
    setValidationError("");

    const parsedDistance = parseOptionalNonNegativeNumber(distanceKm);
    if (parsedDistance === "INVALID") {
      setValidationError(
        "Distancia inválida (ingresá un número mayor o igual a 0).",
      );
      return;
    }

    const parsedCost = parseOptionalNonNegativeNumber(quotedCost);
    if (parsedCost === "INVALID") {
      setValidationError(
        "Precio del envío inválido (ingresá un importe mayor o igual a 0).",
      );
      return;
    }

    const payload: UpdateCommandLogisticsPayload = {
      commandId: item.commandId,
      stopId: item.stopId,
      destinationAddress: address.trim(),
      distanceKm: parsedDistance,
      quotedCost: parsedCost,
      commandNotes: commandNotes.trim() || null,
    };
    await onSaveLogistics(payload);
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await submitLogistics();
  };

  const handleFormKeyDown = async (
    event: React.KeyboardEvent<HTMLFormElement>,
  ) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (onSaveLogistics) await submitLogistics();
    }
  };

  const handleConfirmCancel = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!item || !onCancel) return;
    await onCancel(item.commandId, cancelReason.trim() || undefined);
    setCancelMode(false);
    setCancelReason("");
  };

  const handleOpenCourierEditor = async () => {
    if (!item) return;
    const canPick = Boolean(onAssignCourier) && couriers.length > 0;
    if (!(canPick || onReassign)) return;
    if (canPick) {
      setEditingCourier(true);
      return;
    }
    if (item.stopId) {
      await onReassign(item.commandId, item.stopId);
    }
  };

  const onLocationFound = async (location: DestinationCoordinates | null) => {
    setLocation(location);
    if (location && item) {
      const cotizacion = await quoteDelivery({
        origin: {
          latitude: item.origin.latitude,
          longitude: item.origin.longitude,
        },
        destination: location,
        conditions: {
          demandLevel: "NORMAL",
          weatherLevel: "NORMAL",
          serviceSuspended: false,
        },
      });

      setDistanceKm(String(cotizacion.distanceKm.toFixed(2)));
      setQuotedCost(String(cotizacion.price));
    }
  };

  const handleConfirmCourierForm = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (!item || !selectedCourierId || !item.stopId) return;
    const activeCourierId = item.delivery?.courierId ?? currentCourierId;
    const isAssigned = Boolean(activeCourierId) || hasCourier;

    console.log(`asing o reasing`, hasCourier, activeCourierId, isAssigned)
    if (!isAssigned) {
      await onAssignCourier(selectedCourierId, item.stopId);
    } else {
      onReassign(selectedCourierId, item.stopId);
    }
    setEditingCourier(false);
    setCourierSearch("");
  };

  const handleReset = () => {
    if (!item) return;
    setAddress(item.destination?.address ?? "");
    setDistanceKm(item.distanceKm != null ? String(item.distanceKm) : "");
    setQuotedCost(item.quotedCost != null ? String(item.quotedCost) : "");
    setCommandNotes(item.commandNotes ?? "");
    setValidationError("");
  };

  if (!open || !item) return null;

  const hasCourier = Boolean(currentCourierId);
  const canCancel = CANCELLABLE_STATUSES.has(item.logisticsStatus);
  const canPickCourier = couriers.length > 0;
  const canInteractWithCourier = canPickCourier

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Pedido ${item.commandId.slice(0, 8)}`}
    >
      <aside
        className="flex h-full w-full max-w-xl flex-col border-l border-white/10 bg-[#0d131d] text-zinc-200 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <CommandHeader
          item={item}
          quotedCost={quotedCost}
          copiedId={copiedId}
          onCopy={handleCopy}
          onClose={onClose}
        />

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <CourierSection
            item={item}
            couriers={couriers}
            editingCourier={editingCourier}
            selectedCourierId={selectedCourierId}
            courierSearch={courierSearch}
            filteredCouriers={filteredCouriers}
            currentCourierId={currentCourierId}
            hasCourier={hasCourier}
            canPickCourier={canPickCourier}
            canInteractWithCourier={canInteractWithCourier}
            courierSearchRef={courierSearchRef}
            onSearchChange={setCourierSearch}
            onSelectedCourierChange={setSelectedCourierId}
            onCancelEdit={() => {
              setEditingCourier(false);
              setCourierSearch("");
            }}
            onConfirm={handleConfirmCourierForm}
            onOpenEditor={() => void handleOpenCourierEditor()}
          />

          <DestinationSection
            item={item}
            address={address}
            deliveryCompanyId={deliveryCompanyId}
            distanceKm={distanceKm}
            quotedCost={quotedCost}
            commandNotes={commandNotes}
            location={location}
            paymentAmount={paymentAmount}
            onPaymentAmountChange={setPaymentAmount}
            onLocationFound={onLocationFound}
            hasChanges={hasChanges}
            validationError={validationError}
            onSaveLogistics={onSaveLogistics}
            onAddressChange={setAddress}
            onDistanceChange={setDistanceKm}
            onQuotedCostChange={setQuotedCost}
            onNotesChange={setCommandNotes}
            onReset={handleReset}
            onSubmit={handleFormSubmit}
            onKeyDown={handleFormKeyDown}
            addressInputRef={addressInputRef}
          />

          <TechnicalDetailsSection
            item={item}
            expanded={showTechnicalDetails}
            cancelMode={cancelMode}
            cancelReason={cancelReason}
            canCancel={canCancel}
            cancelInputRef={cancelInputRef}
            onToggle={() => setShowTechnicalDetails((prev) => !prev)}
            onCancelMode={() => setCancelMode(true)}
            onCancelReasonChange={setCancelReason}
            onCancelModeClose={() => setCancelMode(false)}
            onConfirmCancel={handleConfirmCancel}
          />
        </div>

        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-white/[0.08] bg-[#0b111a] px-4 py-3">
          <button
            type="button"
            onClick={() => onCancel(item.stopId || "")}
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            Rechazar
          </button>
          {item.logisticsStatus === "PENDING" && onAccept && (
            <button
              type="button"
              onClick={() => onAccept(item.commandId)}
              className="rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-[#06130d] hover:bg-emerald-400"
            >
              Aceptar
            </button>
          )}
          {onSaveLogistics && (
            <button
              type="submit"
              form="command-logistics-form"
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-[#061218] transition hover:bg-cyan-300"
            >
              <Save size={14} />
              Guardar
            </button>
          )}
        </footer>
      </aside>
    </div>
  );
}
