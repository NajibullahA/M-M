import { z } from "zod";

import {
  centsValueSchema,
  cityValueSchema,
  emailValueSchema,
  freeTextSchema,
  optionalPhoneValueSchema,
  postalCodeValueSchema,
  slugValueSchema,
  streetValueSchema,
} from "@/lib/validation";

const nullableText = z
  .string()
  .trim()
  .max(254)
  .transform((value) => value || null);

export const openingRangeSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  openTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  closeTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});

export const branchFormSchema = z
  .object({
    name: freeTextSchema(80).pipe(z.string().min(2)),
    slug: slugValueSchema,
    addressLine1: streetValueSchema,
    addressLine2: nullableText,
    postalCode: postalCodeValueSchema,
    city: cityValueSchema,
    phone: optionalPhoneValueSchema,
    email: z
      .union([z.literal(""), emailValueSchema])
      .transform((value) => value || null),
    halal: z.boolean(),
    isActive: z.boolean(),
    pickupEnabled: z.boolean(),
    deliveryEnabled: z.boolean(),
    deliveryFeeCents: centsValueSchema,
    minOrderCents: centsValueSchema,
    estimatedPrepMinutes: z.number().int().min(1).max(1440),
    paused: z.boolean(),
    openingHours: z.array(openingRangeSchema).max(70),
    postalCodes: z.array(postalCodeValueSchema).max(500),
    copyFromLocationId: z.string().uuid().nullable(),
  })
  .superRefine((value, context) => {
    const keys = new Set<string>();
    value.openingHours.forEach((range, index) => {
      const key = `${range.weekday}:${range.openTime}:${range.closeTime}`;
      if (range.openTime === range.closeTime || keys.has(key)) {
        context.addIssue({
          code: "custom",
          path: ["openingHours", index],
          message: "invalid_range",
        });
      }
      keys.add(key);
    });
  });

export type BranchFormValue = z.infer<typeof branchFormSchema>;

export type BranchEditorValue = BranchFormValue & { id?: string };

export type AdminActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export const initialAdminActionState: AdminActionState = { status: "idle" };

function checked(formData: FormData, name: string) {
  return formData.get(name) === "on";
}

export function parseBranchFormData(formData: FormData) {
  let openingHours: unknown = [];
  try {
    openingHours = JSON.parse(String(formData.get("openingHours") ?? "[]"));
  } catch {
    openingHours = null;
  }
  const postalCodes = Array.from(
    new Set(
      String(formData.get("postalCodes") ?? "")
        .split(/[\s,;]+/)
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
  const rawCopyId = String(formData.get("copyFromLocationId") ?? "");
  return branchFormSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2"),
    postalCode: formData.get("postalCode"),
    city: formData.get("city"),
    phone: formData.get("phone"),
    email: formData.get("email"),
    halal: checked(formData, "halal"),
    isActive: checked(formData, "isActive"),
    pickupEnabled: checked(formData, "pickupEnabled"),
    deliveryEnabled: checked(formData, "deliveryEnabled"),
    deliveryFeeCents: Number(formData.get("deliveryFeeCents")),
    minOrderCents: Number(formData.get("minOrderCents")),
    estimatedPrepMinutes: Number(formData.get("estimatedPrepMinutes")),
    paused: checked(formData, "paused"),
    openingHours,
    postalCodes,
    copyFromLocationId: rawCopyId || null,
  });
}
