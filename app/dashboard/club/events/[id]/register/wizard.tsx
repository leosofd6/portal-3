"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm, FormProvider } from "react-hook-form";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Loader2,
  MapPin,
  TicketCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  defaultSubmissionValues,
  buildSubmissionSchema,
} from "@/lib/validators/dynamic-form";
import type { RegistrationFormField } from "@/lib/validators/events";
import type { RegistrationFormMode } from "@/lib/validators/registrations";
import { registerMembersForEvent } from "@/lib/actions/event-registrations";
import { formatColombo, formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";

import { DynamicField } from "./dynamic-field";

type Member = {
  id: string;
  name: string | null;
  email: string | null;
  avatar_url: string | null;
};

type Props = {
  event: {
    id: string;
    name: string;
    event_date: string;
    event_time: string | null;
    location: string | null;
  };
  form: {
    id: string;
    form_fields: RegistrationFormField[];
    ticket_price: string;
    early_bird_ticket_price: string | null;
    is_early_bird_open: boolean;
    settings: Record<string, unknown>;
  };
  members: Member[];
  alreadyRegisteredIds: string[];
  totalRegistrationsForClub: number;
};

type WizardState = {
  submissions: Record<string, Record<string, unknown>>;
};

export function RegistrationWizard({
  event,
  form: regForm,
  members,
  alreadyRegisteredIds,
  totalRegistrationsForClub,
}: Props) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [mode, setMode] = useState<RegistrationFormMode>("shared");
  const [search, setSearch] = useState("");
  const [submitting, startTransition] = useTransition();

  const applicablePrice = useMemo(() => {
    if (regForm.is_early_bird_open && regForm.early_bird_ticket_price) {
      return Number(regForm.early_bird_ticket_price);
    }
    return Number(regForm.ticket_price);
  }, [regForm]);

  const capacity =
    typeof regForm.settings.capacity === "number"
      ? (regForm.settings.capacity as number)
      : undefined;
  const maxPerClub =
    typeof regForm.settings.max_per_club === "number"
      ? (regForm.settings.max_per_club as number)
      : undefined;

  const formMethods = useForm<WizardState>({
    defaultValues: { submissions: { _shared: {} } },
  });

  const alreadyIds = useMemo(
    () => new Set(alreadyRegisteredIds),
    [alreadyRegisteredIds],
  );
  const eligibleMembers = useMemo(
    () => members.filter((m) => !alreadyIds.has(m.id)),
    [members, alreadyIds],
  );

  const filteredMembers = useMemo(() => {
    if (!search.trim()) return members;
    const q = search.trim().toLowerCase();
    return members.filter(
      (m) =>
        (m.name?.toLowerCase().includes(q) ?? false) ||
        (m.email?.toLowerCase().includes(q) ?? false),
    );
  }, [members, search]);

  const selectedMembers = useMemo(
    () => members.filter((m) => selected.has(m.id)),
    [members, selected],
  );
  const selectedCount = selectedMembers.length;
  const runningTotal = selectedCount * applicablePrice;

  function toggleMember(memberId: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(memberId);
      else next.delete(memberId);
      return next;
    });
  }

  function selectAllEligible(checked: boolean) {
    if (!checked) {
      setSelected(new Set());
      return;
    }
    setSelected(new Set(eligibleMembers.map((m) => m.id)));
  }

  function onNextStep() {
    if (step === 1) {
      if (selected.size === 0) {
        toast.error("Pick at least one member");
        return;
      }
      // Preload form state for per-member mode: one empty submission per member.
      const defaults = defaultSubmissionValues(regForm.form_fields);
      if (mode === "per_member") {
        const next: Record<string, Record<string, unknown>> = {};
        for (const id of selected) next[id] = { ...defaults };
        formMethods.setValue("submissions", next, { shouldValidate: false });
      } else {
        formMethods.setValue(
          "submissions",
          {
            _shared: {
              ...defaults,
              ...(formMethods.getValues("submissions")["_shared"] ?? {}),
            },
          },
          { shouldValidate: false },
        );
      }
      setStep(2);
    } else if (step === 2) {
      // Validate submissions client-side against the dynamic schema.
      const schema = buildSubmissionSchema(regForm.form_fields);
      const submissions = formMethods.getValues("submissions");
      if (mode === "shared") {
        const check = schema.safeParse(submissions["_shared"] ?? {});
        if (!check.success) {
          toast.error(check.error.issues[0]?.message ?? "Form has errors");
          return;
        }
      } else {
        for (const id of selected) {
          const check = schema.safeParse(submissions[id] ?? {});
          if (!check.success) {
            toast.error(
              `Member form: ${check.error.issues[0]?.message ?? "invalid"}`,
            );
            return;
          }
        }
      }
      setStep(3);
    }
  }

  function onSubmit() {
    startTransition(async () => {
      const submissions = formMethods.getValues("submissions");
      const result = await registerMembersForEvent({
        event_id: event.id,
        registration_form_id: regForm.id,
        member_ids: Array.from(selected),
        mode,
        submissions,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const { inserted, skipped } = result.data;
      toast.success(
        `Registered ${inserted.length}${skipped ? ` · skipped ${skipped} already registered` : ""}`,
      );
      router.push("/dashboard/club/registrations");
    });
  }

  return (
    <FormProvider {...formMethods}>
      <div className="grid gap-6">
        {/* Event summary card */}
        <section className="flex flex-col gap-3 rounded-xl border bg-background p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Registering for
            </p>
            <h2 className="text-lg font-semibold tracking-tight">{event.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5" />
                {formatColombo(event.event_date)}
              </span>
              {event.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-3.5" />
                  {event.location}
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge
              variant="outline"
              className={cn(
                "font-medium",
                regForm.is_early_bird_open && regForm.early_bird_ticket_price
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  : "",
              )}
            >
              <TicketCheck className="size-3.5" />
              {regForm.is_early_bird_open && regForm.early_bird_ticket_price
                ? `Early bird ${formatLKR(applicablePrice)}`
                : formatLKR(applicablePrice)}
            </Badge>
            {capacity !== undefined ? (
              <span className="text-xs text-muted-foreground">
                Capacity {capacity}
              </span>
            ) : null}
            {maxPerClub !== undefined ? (
              <span className="text-xs text-muted-foreground">
                Your club: {totalRegistrationsForClub}/{maxPerClub}
              </span>
            ) : null}
          </div>
        </section>

        {/* Step indicator */}
        <StepIndicator step={step} />

        {step === 1 ? (
          <Step1
            members={filteredMembers}
            allMembers={members}
            eligibleMembers={eligibleMembers}
            alreadyIds={alreadyIds}
            selected={selected}
            search={search}
            setSearch={setSearch}
            toggleMember={toggleMember}
            selectAllEligible={selectAllEligible}
            selectedCount={selectedCount}
            runningTotal={runningTotal}
          />
        ) : null}

        {step === 2 ? (
          <Step2
            mode={mode}
            setMode={(next) => {
              const defaults = defaultSubmissionValues(regForm.form_fields);
              const current = formMethods.getValues("submissions");
              if (next === "shared") {
                const shared = current["_shared"] ?? defaults;
                formMethods.setValue(
                  "submissions",
                  { _shared: shared },
                  { shouldValidate: false },
                );
              } else {
                const out: Record<string, Record<string, unknown>> = {};
                for (const m of selectedMembers) {
                  out[m.id] = current[m.id] ?? { ...defaults };
                }
                formMethods.setValue("submissions", out, {
                  shouldValidate: false,
                });
              }
              setMode(next);
            }}
            fields={regForm.form_fields}
            selectedMembers={selectedMembers}
            disabled={submitting}
          />
        ) : null}

        {step === 3 ? (
          <Step3
            event={event}
            selectedMembers={selectedMembers}
            mode={mode}
            fields={regForm.form_fields}
            submissions={formMethods.getValues("submissions")}
            applicablePrice={applicablePrice}
            isEarlyBird={
              regForm.is_early_bird_open && !!regForm.early_bird_ticket_price
            }
          />
        ) : null}

        <Separator />

        {/* Footer nav */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-muted-foreground">
            {selectedCount > 0
              ? `${selectedCount} member${selectedCount === 1 ? "" : "s"} · ${formatLKR(runningTotal)}`
              : "Pick members to begin."}
          </div>
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
                disabled={submitting}
              >
                <ArrowLeft className="size-4" />
                Back
              </Button>
            ) : null}
            {step < 3 ? (
              <Button
                type="button"
                onClick={onNextStep}
                disabled={submitting || selectedCount === 0}
              >
                Continue
                <ArrowRight className="size-4" />
              </Button>
            ) : (
              <Button onClick={onSubmit} disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Submitting…
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" />
                    Confirm registration
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </FormProvider>
  );
}

// ---------- Step 1: pick members ----------

function Step1({
  members,
  allMembers,
  eligibleMembers,
  alreadyIds,
  selected,
  search,
  setSearch,
  toggleMember,
  selectAllEligible,
  selectedCount,
  runningTotal,
}: {
  members: Member[];
  allMembers: Member[];
  eligibleMembers: Member[];
  alreadyIds: Set<string>;
  selected: Set<string>;
  search: string;
  setSearch: (v: string) => void;
  toggleMember: (id: string, checked: boolean) => void;
  selectAllEligible: (checked: boolean) => void;
  selectedCount: number;
  runningTotal: number;
}) {
  const allEligibleSelected =
    eligibleMembers.length > 0 &&
    eligibleMembers.every((m) => selected.has(m.id));

  return (
    <section className="rounded-xl border bg-background">
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            Step 1 — Pick members
          </h3>
          <p className="text-sm text-muted-foreground">
            {allMembers.length} member{allMembers.length === 1 ? "" : "s"} in
            your club. Members already registered are disabled.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-56"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <Checkbox
                  checked={allEligibleSelected}
                  onCheckedChange={(v) => selectAllEligible(v === true)}
                  aria-label="Select all eligible members"
                />
              </TableHead>
              <TableHead>Member</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                  No members match.
                </TableCell>
              </TableRow>
            ) : (
              members.map((m) => {
                const already = alreadyIds.has(m.id);
                const initials = m.name
                  ? m.name
                      .split(/\s+/)
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  : "?";
                return (
                  <TableRow key={m.id} className={already ? "opacity-60" : ""}>
                    <TableCell>
                      <Checkbox
                        checked={selected.has(m.id)}
                        disabled={already}
                        onCheckedChange={(v) => toggleMember(m.id, v === true)}
                        aria-label={`Select ${m.name ?? "member"}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-7">
                          {m.avatar_url ? (
                            <AvatarImage src={m.avatar_url} alt="" />
                          ) : null}
                          <AvatarFallback className="text-[10px]">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{m.name ?? "—"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {m.email ?? "—"}
                    </TableCell>
                    <TableCell>
                      {already ? (
                        <Badge variant="outline">Registered</Badge>
                      ) : selected.has(m.id) ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        >
                          Selected
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Eligible
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <div className="border-t bg-muted/20 px-5 py-3 text-sm">
        <span className="font-medium">
          {selectedCount} selected · {formatLKR(runningTotal)}
        </span>
      </div>
    </section>
  );
}

// ---------- Step 2: dynamic form (shared or per-member) ----------

function Step2({
  mode,
  setMode,
  fields,
  selectedMembers,
  disabled,
}: {
  mode: RegistrationFormMode;
  setMode: (mode: RegistrationFormMode) => void;
  fields: RegistrationFormField[];
  selectedMembers: Member[];
  disabled: boolean;
}) {
  return (
    <section className="rounded-xl border bg-background">
      <div className="flex flex-col gap-3 border-b px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">
            Step 2 — Fill the form
          </h3>
          <p className="text-sm text-muted-foreground">
            {fields.length} field{fields.length === 1 ? "" : "s"} to answer per
            registration.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Label className="text-xs">Mode</Label>
          <Tabs
            value={mode}
            onValueChange={(v) => setMode(v as RegistrationFormMode)}
          >
            <TabsList>
              <TabsTrigger value="shared">Same answers for all</TabsTrigger>
              <TabsTrigger value="per_member">Per-member</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      <div className="px-5 py-5">
        {mode === "shared" ? (
          <div className="grid gap-4">
            {fields.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This event collects no extra fields.
              </p>
            ) : (
              fields.map((field) => (
                <DynamicField
                  key={field.key}
                  field={field}
                  path={`submissions._shared.${field.key}`}
                  disabled={disabled}
                />
              ))
            )}
          </div>
        ) : (
          <Tabs
            defaultValue={selectedMembers[0]?.id}
            orientation="vertical"
            className="flex gap-6"
          >
            <TabsList className="h-auto w-56 shrink-0 flex-col items-stretch justify-start gap-1 bg-transparent p-0">
              {selectedMembers.map((m) => (
                <TabsTrigger
                  key={m.id}
                  value={m.id}
                  className="justify-start gap-2 px-3 py-2"
                >
                  <Avatar className="size-6">
                    {m.avatar_url ? <AvatarImage src={m.avatar_url} alt="" /> : null}
                    <AvatarFallback className="text-[10px]">
                      {(m.name ?? "?")
                        .split(/\s+/)
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{m.name ?? m.email ?? m.id}</span>
                </TabsTrigger>
              ))}
            </TabsList>
            {selectedMembers.map((m) => (
              <TabsContent key={m.id} value={m.id} className="flex-1 m-0">
                <div className="grid gap-4">
                  {fields.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No extra fields for this event.
                    </p>
                  ) : (
                    fields.map((field) => (
                      <DynamicField
                        key={field.key}
                        field={field}
                        path={`submissions.${m.id}.${field.key}`}
                        disabled={disabled}
                      />
                    ))
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        )}
      </div>
    </section>
  );
}

// ---------- Step 3: review ----------

function Step3({
  event,
  selectedMembers,
  mode,
  fields,
  submissions,
  applicablePrice,
  isEarlyBird,
}: {
  event: { name: string; event_date: string; location: string | null };
  selectedMembers: Member[];
  mode: RegistrationFormMode;
  fields: RegistrationFormField[];
  submissions: Record<string, Record<string, unknown>>;
  applicablePrice: number;
  isEarlyBird: boolean;
}) {
  const total = selectedMembers.length * applicablePrice;

  return (
    <section className="grid gap-4 rounded-xl border bg-background p-5">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Step 3 — Review and confirm
        </h3>
        <p className="text-sm text-muted-foreground">
          Submitting will mark these {selectedMembers.length} registration
          {selectedMembers.length === 1 ? "" : "s"} as pending payment.
        </p>
      </div>

      <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Event
          </p>
          <p className="font-medium">{event.name}</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Members
          </p>
          <p className="font-medium">
            {selectedMembers.length} ·{" "}
            <span className="text-muted-foreground">
              <Users className="inline size-3.5" />
            </span>
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Tier
          </p>
          <p className="font-medium">
            {isEarlyBird ? "Early bird" : "Regular"} · {formatLKR(applicablePrice)}
          </p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Total
          </p>
          <p className="text-lg font-semibold">{formatLKR(total)}</p>
        </div>
      </div>

      <details className="rounded-lg border bg-muted/10 p-4 text-sm">
        <summary className="cursor-pointer font-medium">
          Show submitted answers
        </summary>
        <div className="mt-3 grid gap-3">
          {mode === "shared" ? (
            <SubmissionPreview
              title="Shared answers"
              fields={fields}
              answers={submissions["_shared"] ?? {}}
            />
          ) : (
            selectedMembers.map((m) => (
              <SubmissionPreview
                key={m.id}
                title={m.name ?? m.email ?? m.id}
                fields={fields}
                answers={submissions[m.id] ?? {}}
              />
            ))
          )}
        </div>
      </details>
    </section>
  );
}

function SubmissionPreview({
  title,
  fields,
  answers,
}: {
  title: string;
  fields: RegistrationFormField[];
  answers: Record<string, unknown>;
}) {
  return (
    <div className="rounded-md border bg-background p-3">
      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {fields.length === 0 ? (
        <p className="text-sm text-muted-foreground">No extra fields.</p>
      ) : (
        <dl className="mt-2 grid gap-1">
          {fields.map((field) => (
            <div key={field.key} className="flex gap-2 text-sm">
              <dt className="min-w-32 text-muted-foreground">{field.label}</dt>
              <dd className="font-medium">
                {String(answers[field.key] ?? "—") || "—"}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function StepIndicator({ step }: { step: 1 | 2 | 3 }) {
  const steps: Array<{ id: 1 | 2 | 3; label: string }> = [
    { id: 1, label: "Members" },
    { id: 2, label: "Form" },
    { id: 3, label: "Review" },
  ];
  return (
    <ol className="flex items-center gap-2 text-sm">
      {steps.map((s, i) => (
        <li key={s.id} className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-6 place-items-center rounded-full border text-xs font-semibold",
              s.id === step
                ? "border-foreground bg-foreground text-background"
                : s.id < step
                  ? "border-foreground/30 bg-foreground/10 text-foreground"
                  : "border-border text-muted-foreground",
            )}
          >
            {s.id < step ? <CheckCircle2 className="size-3.5" /> : s.id}
          </span>
          <span
            className={cn(
              s.id === step ? "font-medium" : "text-muted-foreground",
            )}
          >
            {s.label}
          </span>
          {i < steps.length - 1 ? (
            <span className="mx-2 h-px w-8 bg-border" />
          ) : null}
        </li>
      ))}
    </ol>
  );
}
