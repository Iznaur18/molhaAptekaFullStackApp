import { approveProductModerationBodySchema } from "@molha/api-contract";

import { validateBodyZod } from "../../middlewares/validateBodyZod.js";

export const approveProductModerationValidation = [
  validateBodyZod(approveProductModerationBodySchema),
];
