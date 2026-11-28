"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  CreateLogisticsNodeDto,
  LogisticsNode,
  UpdateLogisticsNodeDto,
} from "../types/logistics-node";
import { logisticsNodesLocal } from "@/mini-back/infrastructure/dexie/repository/logistics-nodes-repository";
import {
  createLogisticsNodeWithCache,
  deleteLogisticsNodeWithCache,
  syncLogisticsNodesFromServer,
  updateLogisticsNodeWithCache,
} from "@/mini-back/infrastructure/dexie/store/logistics-nodes-store";

const LogisticsNodeMap = dynamic(
  () => import("./LogisticsNodeMap").then((m) => m.LogisticsNodeMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50 text-sm font-medium text-gray-500">
        Cargando mapa de nodos logísticos...
      </div>
    ),
  },
);

export default function LogisticsNodesPage() {
  const [nodes, setNodes] = useState<LogisticsNode[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadAndSyncNodes = useCallback(async (isCancelled?: () => boolean) => {
    setIsFetching(true);
    setErrorMessage(null);

    try {
      // Pintamos caché local si ya existe para respuesta inmediata
      const cached = await logisticsNodesLocal.getAll();
      if (!isCancelled?.() && cached.length > 0) {
        setNodes(cached);
      }

      // En esta pantalla consultamos al servidor y actualizamos Dexie
      const freshNodes = await syncLogisticsNodesFromServer();
      if (!isCancelled?.()) {
        setNodes(freshNodes);
      }
    } catch (error) {
      if (!isCancelled?.()) {
        console.error("Error sincronizando nodos logísticos:", error);
        setErrorMessage(
          "No se pudieron sincronizar los nodos desde el servidor.",
        );
      }
    } finally {
      if (!isCancelled?.()) {
        setIsFetching(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadAndSyncNodes(() => cancelled);

    return () => {
      cancelled = true;
    };
  }, [loadAndSyncNodes]);

  const handleNodeCreated = async (payload: CreateLogisticsNodeDto) => {
    setIsMutating(true);
    setErrorMessage(null);

    try {
      const createdNode = await createLogisticsNodeWithCache(payload);
      if (createdNode) setNodes((prev) => [...prev, createdNode]);
    } catch (error) {
      console.error("Error creando nodo logístico:", error);
      setErrorMessage("No se pudo crear el nodo logístico.");
      throw error;
    } finally {
      setIsMutating(false);
    }
  };

  const handleNodeEdited = async (
    id: string,
    payload: UpdateLogisticsNodeDto,
  ) => {
    setIsMutating(true);
    setErrorMessage(null);

    try {
      const updatedNode = await updateLogisticsNodeWithCache(id, payload);
      if (updatedNode)
        setNodes((prev) =>
          prev.map((item) => (item.id === id ? updatedNode : item)),
        );
    } catch (error) {
      console.error("Error actualizando nodo logístico:", error);
      setErrorMessage("No se pudieron guardar los cambios del nodo.");
      throw error;
    } finally {
      setIsMutating(false);
    }
  };

  const handleNodeDeleted = async (id: string) => {
    setIsMutating(true);
    setErrorMessage(null);

    try {
      await deleteLogisticsNodeWithCache(id);
      setNodes((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      console.error("Error eliminando nodo logístico:", error);
      setErrorMessage("No se pudo eliminar el nodo logístico.");
      throw error;
    } finally {
      setIsMutating(false);
    }
  };

  return (
    <main className="relative h-screen w-full">
      {errorMessage && (
        <div className="fixed bottom-4 left-4 z-[1200] flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 shadow-lg">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => void loadAndSyncNodes()}
            className="rounded-lg bg-red-100 px-2.5 py-1 font-semibold text-red-800 hover:bg-red-200"
          >
            Reintentar
          </button>
        </div>
      )}

      <LogisticsNodeMap
        nodes={nodes}
        onNodeCreated={handleNodeCreated}
        onNodeEdited={handleNodeEdited}
        onNodeDeleted={handleNodeDeleted}
        isLoading={isFetching || isMutating}
      />
    </main>
  );
}
