import { createCrudHandlers } from "../utils/handlerFactory";
const handlers = createCrudHandlers('payment', 'Payment_id');
export const { GET, POST, PUT, DELETE } = handlers;