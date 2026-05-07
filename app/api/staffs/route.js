import { createCrudHandlers } from "../utils/handlerFactory";
const handlers = createCrudHandlers('staffs', 'Staff_id');
export const { GET, POST, PUT, DELETE } = handlers;