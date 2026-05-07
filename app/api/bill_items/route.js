import { createCrudHandlers } from "../utils/handlerFactory";
const handlers = createCrudHandlers('bill_items', 'Bill_item_id');
export const { GET, POST, PUT, DELETE } = handlers;