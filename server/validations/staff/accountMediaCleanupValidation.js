import {
  accountMediaCleanupJobIdParamsSchema,
  accountMediaCleanupReviewBodySchema,
} from "@molha/api-contract";

import { validateBodyZod } from "../../middlewares/validateBodyZod.js";
import { validateParamsZod } from "../../middlewares/validateParamsZod.js";

export const accountMediaCleanupJobIdValidation = [
  validateParamsZod(accountMediaCleanupJobIdParamsSchema),
];

export const accountMediaCleanupReviewValidation = [
  validateParamsZod(accountMediaCleanupJobIdParamsSchema),
  validateBodyZod(accountMediaCleanupReviewBodySchema),
];
