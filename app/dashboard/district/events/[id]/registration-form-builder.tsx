"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
  FIELD_TYPES,
  registrationFormInputSchema,
  type FieldType,
  type RegistrationFormField,
  type RegistrationFormInput,
} from "@/lib/validators/events";
import {
  saveRegistrationForm,
  type RegistrationFormRow,
} from "@/lib/actions/events";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Shape used in the form state. `options` is always a string[] in state so
// RHF can edit it; we only include it in the submission for select fields.
type FieldRow = {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: string[];
};

type FormState = {
  fields: FieldRow[];
  settings: {
    max_per_club: string;
    capacity: string;
    opens_at: string;
    closes_at: string;
    confirmation_message: string;
  };
  ticket_price: string;
  early_bird_ticket_price: string;
  is_early_bird_open: boolean;
  is_active: boolean;
};

const TYPE_LABELS: Record<FieldType, string> = {
  text: "Short text",
  textarea: "Long text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  select: "Select (dropdown)",
  checkbox: "Checkbox",
};

const DEFAULT_FIELD: FieldRow = {
  key: "",
  label: "",
  type: "text",
  required: false,
  options: [],
};

type Props = {
  eventId: string;
  existing: RegistrationFormRow | null;
};

export function RegistrationFormBuilder({ eventId, existing }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const form = useForm<FormState>({
    defaultValues: stateFromExisting(existing),
  });

  const fields = useFieldArray({ control: form.control, name: "fields" });

  function onSubmit(state: FormState) {
    const payload: RegistrationFormInput = {
      form_fields: state.fields.map((row) => fieldRowToSchema(row)),
      settings: {
        max_per_club: state.settings.max_per_club
          ? Number(state.settings.max_per_club)
          : undefined,
        capacity: state.settings.capacity
          ? Number(state.settings.capacity)
          : undefined,
        opens_at: state.settings.opens_at || undefined,
        closes_at: state.settings.closes_at || undefined,
        confirmation_message: state.settings.confirmation_message || undefined,
      },
      ticket_price: state.ticket_price,
      early_bird_ticket_price: state.early_bird_ticket_price,
      is_early_bird_open: state.is_early_bird_open,
      is_active: state.is_active,
    };

    const parsed = registrationFormInputSchema.safeParse(payload);
    if (!parsed.success) {
      // Surface the first error as a toast and a form-level note.
      const first = parsed.error.issues[0];
      const message = first?.message ?? "Form has errors";
      toast.error(message);
      return;
    }

    startTransition(async () => {
      const result = await saveRegistrationForm(
        eventId,
        parsed.data,
        existing?.id,
      );
      if (result.ok) {
        toast.success(
          state.is_active
            ? "Registration form saved and activated"
            : "Registration form saved",
        );
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-8">
        <section className="rounded-xl border bg-background p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold tracking-tight">
                Form fields
              </h3>
              <p className="text-sm text-muted-foreground">
                Collected from each registrant. Use lowercase keys
                (snake_case).
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fields.append({ ...DEFAULT_FIELD })}
              disabled={pending}
            >
              <Plus className="size-4" />
              Add field
            </Button>
          </div>

          <Separator className="my-4" />

          {fields.fields.length === 0 ? (
            <EmptyFields onAdd={() => fields.append({ ...DEFAULT_FIELD })} />
          ) : (
            <ul className="flex flex-col gap-3">
              {fields.fields.map((field, index) => (
                <li
                  key={field.id}
                  className="rounded-lg border bg-muted/20 p-4"
                >
                  <FieldEditor
                    index={index}
                    isFirst={index === 0}
                    isLast={index === fields.fields.length - 1}
                    onMoveUp={() => fields.move(index, index - 1)}
                    onMoveDown={() => fields.move(index, index + 1)}
                    onRemove={() => fields.remove(index)}
                    form={form}
                  />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h3 className="text-base font-semibold tracking-tight">Pricing</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="ticket_price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ticket price (LKR)</FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="2000"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="early_bird_ticket_price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Early-bird price (LKR)</FormLabel>
                  <FormControl>
                    <Input
                      type="text"
                      inputMode="decimal"
                      placeholder="1500"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional. Leave empty if no early-bird tier.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="is_early_bird_open"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2.5">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      disabled={pending}
                    />
                  </FormControl>
                  <div className="leading-tight">
                    <p className="text-sm font-medium">
                      Early-bird window is open
                    </p>
                    <p className="text-xs text-muted-foreground">
                      New registrations are marked as early-bird while this is
                      on.
                    </p>
                  </div>
                </div>
              </FormItem>
            )}
          />
        </section>

        <section className="grid gap-5 rounded-xl border bg-background p-6">
          <h3 className="text-base font-semibold tracking-tight">Settings</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="settings.capacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Total capacity</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      placeholder="No limit"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Optional global cap across all clubs.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="settings.max_per_club"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Max per club</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="numeric"
                      placeholder="No limit"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="settings.opens_at"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Registration opens</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="settings.closes_at"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Registration closes</FormLabel>
                  <FormControl>
                    <Input
                      type="datetime-local"
                      disabled={pending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="settings.confirmation_message"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Confirmation message</FormLabel>
                <FormControl>
                  <Textarea
                    rows={3}
                    placeholder="See you at the event!"
                    disabled={pending}
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Appears on the success screen and in the confirmation email.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </section>

        <section className="flex flex-col gap-4 rounded-xl border bg-background p-6 sm:flex-row sm:items-center sm:justify-between">
          <FormField
            control={form.control}
            name="is_active"
            render={({ field }) => (
              <FormItem className="flex-1">
                <div className="flex items-center gap-3 rounded-md border bg-muted/20 px-3 py-2.5">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(v) => field.onChange(v === true)}
                      disabled={pending}
                    />
                  </FormControl>
                  <div className="leading-tight">
                    <p className="text-sm font-medium">Activate this form</p>
                    <p className="text-xs text-muted-foreground">
                      Only one form per event can be active. Saving here will
                      deactivate any other forms for this event.
                    </p>
                  </div>
                </div>
              </FormItem>
            )}
          />

          <Button type="submit" disabled={pending}>
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving…
              </>
            ) : existing ? (
              "Save form"
            ) : (
              "Create form"
            )}
          </Button>
        </section>
      </form>
    </Form>
  );
}

function FieldEditor({
  index,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onRemove,
  form,
}: {
  index: number;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  form: ReturnType<typeof useForm<FormState>>;
}) {
  const type = form.watch(`fields.${index}.type`);

  return (
    <div className="grid gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <GripVertical className="size-3.5" />
          Field {index + 1}
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={onMoveUp}
            disabled={isFirst}
            aria-label="Move up"
          >
            <ArrowUp className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={onMoveDown}
            disabled={isLast}
            aria-label="Move down"
          >
            <ArrowDown className="size-3.5" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={onRemove}
            aria-label="Remove field"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_180px]">
        <FormField
          control={form.control}
          name={`fields.${index}.label`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Label</FormLabel>
              <FormControl>
                <Input placeholder="Dietary restrictions" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`fields.${index}.key`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Key</FormLabel>
              <FormControl>
                <Input placeholder="dietary_restrictions" {...field} />
              </FormControl>
              <FormDescription>Stored as JSON key.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name={`fields.${index}.type`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {FIELD_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormItem>
          )}
        />
      </div>

      <div className="flex items-center gap-3">
        <FormField
          control={form.control}
          name={`fields.${index}.required`}
          render={({ field }) => (
            <FormItem className="flex items-center gap-2">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                />
              </FormControl>
              <FormLabel className="!mt-0 text-sm font-normal">
                Required
              </FormLabel>
            </FormItem>
          )}
        />
      </div>

      {type === "select" ? (
        <FormField
          control={form.control}
          name={`fields.${index}.options`}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Options</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  placeholder={`Veg\nNon-veg\nVegan`}
                  value={(field.value ?? []).join("\n")}
                  onChange={(e) =>
                    field.onChange(
                      e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    )
                  }
                />
              </FormControl>
              <FormDescription>One option per line.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      ) : null}
    </div>
  );
}

function EmptyFields({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-dashed bg-muted/30 px-6 py-12 text-center">
      <p className="text-sm font-medium">No fields yet</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        Add fields to collect from each registrant. Common starters: full name,
        meal preference, t-shirt size.
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <Plus className="size-4" />
        Add first field
      </Button>
    </div>
  );
}

function stateFromExisting(existing: RegistrationFormRow | null): FormState {
  const fields = (existing?.form_fields ?? []) as RegistrationFormField[];
  const settings = (existing?.settings ?? {}) as Record<string, unknown>;

  return {
    fields: fields.map((f) => ({
      key: f.key,
      label: f.label,
      type: f.type,
      required: f.required,
      options: "options" in f ? f.options : [],
    })),
    settings: {
      max_per_club:
        settings.max_per_club !== undefined && settings.max_per_club !== null
          ? String(settings.max_per_club)
          : "",
      capacity:
        settings.capacity !== undefined && settings.capacity !== null
          ? String(settings.capacity)
          : "",
      opens_at: typeof settings.opens_at === "string" ? settings.opens_at : "",
      closes_at:
        typeof settings.closes_at === "string" ? settings.closes_at : "",
      confirmation_message:
        typeof settings.confirmation_message === "string"
          ? settings.confirmation_message
          : "",
    },
    ticket_price: existing?.ticket_price ?? "",
    early_bird_ticket_price: existing?.early_bird_ticket_price ?? "",
    is_early_bird_open: existing?.is_early_bird_open ?? false,
    is_active: existing?.is_active ?? false,
  };
}

function fieldRowToSchema(row: FieldRow): RegistrationFormField {
  if (row.type === "select") {
    return {
      key: row.key,
      label: row.label,
      required: row.required,
      type: "select",
      options: row.options,
    };
  }
  return {
    key: row.key,
    label: row.label,
    required: row.required,
    type: row.type,
  } as RegistrationFormField;
}
