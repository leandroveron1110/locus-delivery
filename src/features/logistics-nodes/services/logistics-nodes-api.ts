// import {
//   CreateLogisticsNodeInput,
//   LogisticsNode,
//   UpdateLogisticsNodeInput,
// } from "../types/logistics-node";

// const BASE_URL = "/api/logistics-nodes";

// async function request<T>(
//   url: string,
//   options?: RequestInit,
// ): Promise<T> {
//   const response = await fetch(url, {
//     ...options,
//     headers: {
//       "Content-Type": "application/json",
//       ...options?.headers,
//     },
//   });

//   if (!response.ok) {
//     const body = await response.json().catch(() => null);

//     throw new Error(
//       body?.message || "No se pudo completar la operación.",
//     );
//   }

//   if (response.status === 204) {
//     return undefined as T;
//   }

//   return response.json();
// }

// export const logisticsNodesApi = {
//   findAll() {
//     return request<LogisticsNode[]>(BASE_URL);
//   },

//   create(input: CreateLogisticsNodeInput) {
//     return request<LogisticsNode>(BASE_URL, {
//       method: "POST",
//       body: JSON.stringify(input),
//     });
//   },

//   update(id: string, input: UpdateLogisticsNodeInput) {
//     return request<LogisticsNode>(`${BASE_URL}/${id}`, {
//       method: "PATCH",
//       body: JSON.stringify(input),
//     });
//   },

//   delete(id: string) {
//     return request<void>(`${BASE_URL}/${id}`, {
//       method: "DELETE",
//     });
//   },
// };