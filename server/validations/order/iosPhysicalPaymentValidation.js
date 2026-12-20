import { orderIdParamsSchema } from "@molha/api-contract";

import { validateParamsZod } from "../../middlewares/validateParamsZod.js";

export const iosPhysicalPaymentValidation = [validateParamsZod(orderIdParamsSchema)];
