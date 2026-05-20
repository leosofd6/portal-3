import { z, type ZodTypeAny } from "zod";

import type { RegistrationFormField } from "./events";

// Convert a single form_fields[] entry from JSONB into a Zod schema.
// Used at registration submit time to validate `submission_data`.
export function fieldToZod(field: RegistrationFormField): ZodTypeAny {
  let schema: ZodTypeAny;

  switch (field.type) {
    case "email":
      schema = z.string().email("Enter a valid email");
      break;
    case "phone":
      schema = z
        .string()
        .min(7, "Enter a valid phone number")
        .max(20, "Phone number is too long");
      break;
    case "number":
      // Accept either a number or a numeric string from JSON; coerce to number.
      schema = z.coerce.number({ message: "Enter a number" });
      break;
    case "select":
      schema = z.enum(field.options as [string, ...string[]]);
      break;
    case "checkbox":
      schema = z.boolean();
      break;
    case "textarea":
    case "text":
    default:
      schema = z.string().max(2_000);
      break;
  }

  if (!field.required) {
    if (field.type === "checkbox") {
      // Allow false for non-required checkboxes.
      return schema;
    }
    // For string-like fields, allow empty string.
    return z.union([schema, z.literal("")]).optional();
  }

  // Required: explicit empty checks for strings + checkbox.
  if (field.type === "checkbox") {
    return z.literal(true, { message: `${field.label} is required` });
  }
  if (
    field.type === "text" ||
    field.type === "textarea" ||
    field.type === "email" ||
    field.type === "phone"
  ) {
    return (schema as z.ZodString).min(1, `${field.label} is required`);
  }
  return schema;
}

// Build a single submission Zod object from form_fields.
export function buildSubmissionSchema(
  fields: RegistrationFormField[],
): z.ZodObject<Record<string, ZodTypeAny>> {
  const shape: Record<string, ZodTypeAny> = {};
  for (const field of fields) {
    shape[field.key] = fieldToZod(field);
  }
  return z.object(shape);
}

// Empty defaults sized to the schema, used as RHF defaultValues.
export function defaultSubmissionValues(
  fields: RegistrationFormField[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) {
    if (field.type === "checkbox") out[field.key] = false;
    else if (field.type === "number") out[field.key] = "";
    else out[field.key] = "";
  }
  return out;
}
