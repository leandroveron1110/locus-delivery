"use client";

import { useParams } from "next/navigation";
import Loader from "@/features/common/ui/Loader/Loader";
import DispatchControl from "@/features/dispath-control/DispatchControl";

export default function DeliveryOrdersPage() {
  const params = useParams<{ deliveryId: string }>();

  const deliveryId = params?.deliveryId;

  if (!deliveryId) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
        <Loader message="Cargando Ordenes..." />
      </div>
    );
  }


  return (
    <div className="w-full bg-gray-100">
      <DispatchControl deliveryCompanyId={deliveryId} />
    </div>
  );
}
