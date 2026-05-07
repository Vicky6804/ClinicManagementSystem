import { createCrudHandlers } from "../utils/handlerFactory";
const handlers = createCrudHandlers('purchase_orders_items', 'Po_item_id');
export const { GET, POST, PUT, DELETE } = handlers;