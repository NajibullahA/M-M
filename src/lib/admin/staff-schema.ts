import { z } from "zod";

import { emailValueSchema } from "@/lib/validation";

export const staffInviteSchema = z.object({
  email: emailValueSchema,
  locationIds: z.array(z.string().uuid()).min(1).max(100),
});
