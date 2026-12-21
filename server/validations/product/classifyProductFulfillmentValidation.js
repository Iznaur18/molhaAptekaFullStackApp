import { classifyProductFulfillmentBodySchema } from "@molha/api-contract";

import { validateBodyZod } from "../../middlewares/validateBodyZod.js";

export const classifyProductFulfillmentValidation = [
  validateBodyZod(classifyProductFulfillmentBodySchema),
];
