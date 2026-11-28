// "use client";

// import { useCallback, useEffect, useState } from "react";
// import { logisticsNodesApi } from "../services/logistics-nodes-api";
// import {
//   CreateLogisticsNodeInput,
//   LogisticsNode,
//   UpdateLogisticsNodeInput,
// } from "../types/logistics-node";

// export function useLogisticsNodes() {
//   const [nodes, setNodes] = useState<LogisticsNode[]>([]);
//   const [isLoading, setIsLoading] = useState(true);
//   const [isSaving, setIsSaving] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const loadNodes = useCallback(async () => {
//     setIsLoading(true);
//     setError(null);

//     try {
//       const result = await logisticsNodesApi.findAll();
//       setNodes(result);
//     } catch (error) {
//       setError(
//         error instanceof Error
//           ? error.message
//           : "No se pudieron cargar los nodos.",
//       );
//     } finally {
//       setIsLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     void loadNodes();
//   }, [loadNodes]);

//   const createNode = async (input: CreateLogisticsNodeInput) => {
//     setIsSaving(true);

//     try {
//       const created = await logisticsNodesApi.create(input);
//       setNodes((current) => [...current, created]);
//       return created;
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const updateNode = async (
//     id: string,
//     input: UpdateLogisticsNodeInput,
//   ) => {
//     setIsSaving(true);

//     try {
//       const updated = await logisticsNodesApi.update(id, input);

//       setNodes((current) =>
//         current.map((node) => (node.id === id ? updated : node)),
//       );

//       return updated;
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   const deleteNode = async (id: string) => {
//     setIsSaving(true);

//     try {
//       await logisticsNodesApi.delete(id);

//       setNodes((current) =>
//         current.filter((node) => node.id !== id),
//       );
//     } finally {
//       setIsSaving(false);
//     }
//   };

//   return {
//     nodes,
//     isLoading,
//     isSaving,
//     error,
//     loadNodes,
//     createNode,
//     updateNode,
//     deleteNode,
//   };
// }