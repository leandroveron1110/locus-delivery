import Dexie, { type Table } from "dexie";
import {
  LocalLogisticsOrigin,
  LOGISTICS_ORIGIN_STORE,
} from "./schemas/local-logistics-origin";
import {
  LocalLogisticsNode,
  LOGISTICS_NODE_STORE,
} from "./schemas/local-logistics-nodes";
import {
  LocalDeliveryQuote,
  DELIVERY_QUOTE_STORE,
} from "./schemas/local-delivery-quote";
import { DELIVERY_ADDRESS_STORE, LocalDeliveryAddress } from "./schemas/local-delivery-address";

export class HunayDB extends Dexie {
  logisticsOrigin!: Table<LocalLogisticsOrigin>;
  logisticsNodes!: Table<LocalLogisticsNode, string>;
  deliveryQuotes!: Table<LocalDeliveryQuote, string>;
  deliveryAddresses!: Table<LocalDeliveryAddress, string>;

  constructor() {
    super("HunayBusinessDB");

    this.version(2).stores({
      logisticsOrigin: LOGISTICS_ORIGIN_STORE,
      logisticsNodes: LOGISTICS_NODE_STORE,
      deliveryQuotes: DELIVERY_QUOTE_STORE,
      deliveryAddresses: DELIVERY_ADDRESS_STORE,
    });
  }
}

let dbInstance: HunayDB | null = null;

export function getDb() {
  if (!dbInstance) {
    dbInstance = new HunayDB();
  }

  return dbInstance;
}

export const db = getDb();