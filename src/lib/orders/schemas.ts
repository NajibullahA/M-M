import { z } from "zod";

import {
  cityValueSchema,
  emailValueSchema,
  freeTextSchema,
  nameValueSchema,
  phoneValueSchema,
  postalCodeValueSchema,
  streetValueSchema,
} from "@/lib/validation";

export const checkoutDetailsSchema = z
  .object({
    type: z.enum(["pickup", "delivery"]),
    guestName: nameValueSchema,
    guestEmail: emailValueSchema,
    guestPhone: phoneValueSchema,
    deliveryAddressLine1: z
      .union([z.literal(""), streetValueSchema])
      .optional(),
    deliveryAddressLine2: freeTextSchema(120).optional(),
    postalCode: z.union([z.literal(""), postalCodeValueSchema]).optional(),
    deliveryCity: z.union([z.literal(""), cityValueSchema]).optional(),
    requestedTime: z.string().datetime().nullable(),
    notes: freeTextSchema(300),
    legalAccepted: z.literal(true, {
      error: "Bitte akzeptiere AGB und Datenschutz.",
    }),
  })
  .superRefine((value, context) => {
    if (value.type === "pickup") return;
    for (const [field, content] of [
      ["deliveryAddressLine1", value.deliveryAddressLine1],
      ["postalCode", value.postalCode],
      ["deliveryCity", value.deliveryCity],
    ] as const) {
      if (!content)
        context.addIssue({
          code: "custom",
          path: [field],
          message: "Dieses Feld ist erforderlich.",
        });
    }
  });
