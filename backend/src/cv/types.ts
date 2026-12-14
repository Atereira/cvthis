import { z } from "zod";

export const cvContactSchema = z.object({
  name: z.string().min(1),
  email: z.email().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  links: z
    .array(
      z.object({
        label: z.string().min(1),
        url: z.url({ protocol: /^https$/ }),
      }),
    )
    .default([]),
});

export type CvContact = z.infer<typeof cvContactSchema>;
