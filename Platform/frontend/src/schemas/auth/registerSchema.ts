import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tell us what to call you.")
    .max(80, "Keep it under 80 characters."),
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Use at least 8 characters.")
    .regex(/[a-z]/i, "Include at least one letter.")
    .regex(/\d/, "Include at least one number."),
});

export type RegisterFormData = z.infer<typeof registerSchema>;

/** The same three rules as the schema, written for the checklist under the field. */
export function passwordChecks(password: string) {
  return [
    { label: "8 characters or more", met: password.length >= 8 },
    { label: "A letter", met: /[a-z]/i.test(password) },
    { label: "A number", met: /\d/.test(password) },
  ];
}
