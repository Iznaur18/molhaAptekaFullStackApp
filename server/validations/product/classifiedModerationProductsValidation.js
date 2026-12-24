import { classifiedModerationProductsQuerySchema } from "@molha/api-contract";

import { validateQueryZod } from "../../middlewares/validateQueryZod.js";

export const classifiedModerationProductsValidation = [
  validateQueryZod(classifiedModerationProductsQuerySchema),
];
