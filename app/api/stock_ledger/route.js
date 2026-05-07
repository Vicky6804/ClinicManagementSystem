import { createCrudHandlers } from "../utils/handlerFactory";
const handlers = createCrudHandlers('stock_ledger', 'Ledger_id');
export const { GET, POST, PUT, DELETE } = handlers;