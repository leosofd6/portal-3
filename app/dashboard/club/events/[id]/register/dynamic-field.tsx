"use client";

import { useFormContext, type FieldPath, type FieldValues } from "react-hook-form";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

import type { RegistrationFormField } from "@/lib/validators/events";

// Renders one form field from the JSONB form_fields[] entry, against an
// arbitrary RHF path (the wizard nests submissions per member).
export function DynamicField<TValues extends FieldValues>({
  field,
  path,
  disabled,
}: {
  field: RegistrationFormField;
  path: FieldPath<TValues>;
  disabled?: boolean;
}) {
  const { control } = useFormContext<TValues>();

  return (
    <FormField
      control={control}
      name={path}
      render={({ field: rhf }) => (
        <FormItem>
          <FormLabel>
            {field.label}
            {field.required ? (
              <span className="ml-1 text-destructive">*</span>
            ) : null}
          </FormLabel>
          <FormControl>{renderWidget(field, rhf, disabled)}</FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

type RhfField = {
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur: () => void;
  name: string;
};

function renderWidget(
  field: RegistrationFormField,
  rhf: RhfField,
  disabled?: boolean,
): React.ReactElement {
  switch (field.type) {
    case "textarea":
      return (
        <Textarea
          rows={4}
          disabled={disabled}
          value={(rhf.value as string) ?? ""}
          onChange={(e) => rhf.onChange(e.target.value)}
          onBlur={rhf.onBlur}
          name={rhf.name}
        />
      );
    case "select":
      return (
        <Select
          value={(rhf.value as string) ?? ""}
          onValueChange={rhf.onChange}
          disabled={disabled}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pick one" />
          </SelectTrigger>
          <SelectContent>
            {field.options.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "checkbox":
      return (
        <div className="flex items-center gap-2 rounded-md border bg-muted/20 px-3 py-2.5">
          <Checkbox
            checked={rhf.value === true}
            onCheckedChange={(v) => rhf.onChange(v === true)}
            disabled={disabled}
            name={rhf.name}
          />
          <span className="text-sm text-muted-foreground">
            {field.required ? "Required" : "Optional"}
          </span>
        </div>
      );
    case "number":
      return (
        <Input
          type="number"
          inputMode="decimal"
          disabled={disabled}
          value={(rhf.value as string | number | undefined) ?? ""}
          onChange={(e) => rhf.onChange(e.target.value)}
          onBlur={rhf.onBlur}
          name={rhf.name}
        />
      );
    case "email":
      return (
        <Input
          type="email"
          autoComplete="email"
          disabled={disabled}
          value={(rhf.value as string) ?? ""}
          onChange={(e) => rhf.onChange(e.target.value)}
          onBlur={rhf.onBlur}
          name={rhf.name}
        />
      );
    case "phone":
      return (
        <Input
          type="tel"
          inputMode="tel"
          disabled={disabled}
          value={(rhf.value as string) ?? ""}
          onChange={(e) => rhf.onChange(e.target.value)}
          onBlur={rhf.onBlur}
          name={rhf.name}
        />
      );
    case "text":
    default:
      return (
        <Input
          type="text"
          disabled={disabled}
          value={(rhf.value as string) ?? ""}
          onChange={(e) => rhf.onChange(e.target.value)}
          onBlur={rhf.onBlur}
          name={rhf.name}
        />
      );
  }
}
