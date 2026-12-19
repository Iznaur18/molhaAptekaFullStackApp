import {
  productQuestionReportParamsSchema,
  productReviewReportParamsSchema,
  resolveUgcReportsBodySchema,
  submitUgcReportBodySchema,
  ugcReportIdParamsSchema,
} from "@molha/api-contract";

import { validateBodyZod } from "../../middlewares/validateBodyZod.js";
import { validateParamsZod } from "../../middlewares/validateParamsZod.js";

export const submitUgcReportValidation = [validateBodyZod(submitUgcReportBodySchema)];

export const resolveUgcReportsValidation = [
  validateParamsZod(ugcReportIdParamsSchema),
  validateBodyZod(resolveUgcReportsBodySchema),
];

export const productReviewReportParamsValidation = [
  validateParamsZod(productReviewReportParamsSchema),
];

export const productQuestionReportParamsValidation = [
  validateParamsZod(productQuestionReportParamsSchema),
];

export const ugcReportIdParamValidation = [validateParamsZod(ugcReportIdParamsSchema)];
