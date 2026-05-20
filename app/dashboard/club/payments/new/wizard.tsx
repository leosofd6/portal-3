"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileText,
  Loader2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import {
  listPayableRegistrations,
  submitBulkPayment,
  type PendingRegistrationOption,
} from "@/lib/actions/payments";
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_TOLERANCE_LKR,
  submitBulkPaymentSchema,
  type PaymentMethod,
} from "@/lib/validators/payments";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";

type EventOption = { id: string; name: string; pending_count: number };

type Props = {
  clubId: string;
  events: EventOption[];
};

type DetailsState = {
  amount: string;
  method: PaymentMethod;
  reference: string;
  paid_at: string;
  notes: string;
};

const DEFAULT_DETAILS: DetailsState = {
  amount: "",
  method: "bank_transfer",
  reference: "",
  paid_at: "",
  notes: "",
};

export function PaymentWizard({ clubId, events }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [eventId, setEventId] = useState<string>(events[0]?.id ?? "");
  const [regs, setRegs] = useState<PendingRegistrationOption[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [details, setDetails] = useState<DetailsState>(DEFAULT_DETAILS);
  const [proofPath, setProofPath] = useState<string | null>(null);
  const [proofName, setProofName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [submitting, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  // Load registrations whenever the event changes.
  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoadingRegs(true);
    setSelected(new Set());
    listPayableRegistrations(eventId)
      .then((rows) => {
        if (!cancelled) setRegs(rows);
      })
      .finally(() => {
        if (!cancelled) setLoadingRegs(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  const selectedRegs = useMemo(
    () => regs.filter((r) => selected.has(r.id)),
    [regs, selected],
  );
  const runningTotal = useMemo(
    () => selectedRegs.reduce((sum, r) => sum + r.unit_price, 0),
    [selectedRegs],
  );

  // Pre-fill amount when entering step 3 the first time.
  useEffect(() => {
    if (step === 3 && !details.amount) {
      setDetails((d) => ({ ...d, amount: runningTotal.toFixed(2) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  function toggleReg(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function selectAll(checked: boolean) {
    setSelected(checked ? new Set(regs.map((r) => r.id)) : new Set());
  }

  async function onPickProof(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    // Accept images + PDF up to 10MB.
    const ok =
      file.type.startsWith("image/") || file.type === "application/pdf";
    if (!ok) {
      toast.error("Use an image or PDF");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File must be 10 MB or smaller");
      return;
    }

    setUploading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "bin";
      const path = `${clubId}/${Date.now()}-${randomSlug()}.${ext}`;

      const { error } = await supabase.storage
        .from("payment-proofs")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: file.type,
        });

      if (error) {
        toast.error(`Upload failed: ${error.message}`);
        return;
      }
      setProofPath(path);
      setProofName(file.name);
      toast.success("Proof uploaded");
    } finally {
      setUploading(false);
    }
  }

  function nextStep() {
    if (step === 1) {
      if (!eventId) {
        toast.error("Pick an event");
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (selectedRegs.length === 0) {
        toast.error("Pick at least one registration");
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      const amount = Number(details.amount);
      if (Number.isNaN(amount) || amount <= 0) {
        toast.error("Enter a valid amount");
        return;
      }
      if (Math.abs(amount - runningTotal) > PAYMENT_TOLERANCE_LKR) {
        toast.error(
          `Amount (${formatLKR(amount)}) doesn't match the selected total (${formatLKR(runningTotal)}). Tolerance is ±${PAYMENT_TOLERANCE_LKR} LKR.`,
        );
        return;
      }
      if (!details.reference.trim()) {
        toast.error("Enter a reference number / slip number");
        return;
      }
      if (!details.paid_at) {
        toast.error("Pick the date the payment was made");
        return;
      }
      if (!proofPath) {
        toast.error("Upload a proof file");
        return;
      }
      setStep(4);
    }
  }

  function submit() {
    if (!proofPath) {
      toast.error("Upload a proof file");
      return;
    }
    const parsed = submitBulkPaymentSchema.safeParse({
      event_id: eventId,
      registration_ids: Array.from(selected),
      amount: details.amount,
      method: details.method,
      reference: details.reference,
      paid_at: details.paid_at,
      notes: details.notes || undefined,
      proof_path: proofPath,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Form has errors");
      return;
    }

    startTransition(async () => {
      const result = await submitBulkPayment(parsed.data);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Payment submitted for review");
      router.push(`/dashboard/club/payments/${result.data.id}`);
    });
  }

  const currentEvent = events.find((e) => e.id === eventId) ?? null;

  return (
    <div className="grid gap-6">
      <StepIndicator step={step} />

      {step === 1 ? (
        <Step1
          events={events}
          eventId={eventId}
          onChange={setEventId}
          disabled={submitting}
        />
      ) : null}

      {step === 2 ? (
        <Step2
          eventName={currentEvent?.name ?? ""}
          regs={regs}
          loading={loadingRegs}
          selected={selected}
          toggleReg={toggleReg}
          selectAll={selectAll}
          runningTotal={runningTotal}
        />
      ) : null}

      {step === 3 ? (
        <Step3
          details={details}
          setDetails={setDetails}
          runningTotal={runningTotal}
          proofPath={proofPath}
          proofName={proofName}
          uploading={uploading}
          onPickFile={() => fileRef.current?.click()}
          onClearProof={() => {
            setProofPath(null);
            setProofName(null);
          }}
          disabled={submitting}
        />
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={onPickProof}
      />

      {step === 4 ? (
        <Step4
          eventName={currentEvent?.name ?? ""}
          selectedRegs={selectedRegs}
          details={details}
          runningTotal={runningTotal}
          proofName={proofName}
        />
      ) : null}

      <Separator />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted-foreground">
          {selectedRegs.length > 0
            ? `${selectedRegs.length} registration${selectedRegs.length === 1 ? "" : "s"} · ${formatLKR(runningTotal)}`
            : "Pick registrations to begin."}
        </div>
        <div className="flex items-center gap-2">
          {step > 1 ? (
            <Button
              type="button"
              variant="ghost"
              onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
              disabled={submitting}
            >
              <ArrowLeft className="size-4" />
              Back
            </Button>
          ) : null}
          {step < 4 ? (
            <Button onClick={nextStep} disabled={submitting}>
              Continue
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button onClick={submit} disabled={submitting || !proofPath}>
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting…
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  Submit payment
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- Step 1 ----------

function Step1({
  events,
  eventId,
  onChange,
  disabled,
}: {
  events: EventOption[];
  eventId: string;
  onChange: (id: string) => void;
  disabled: boolean;
}) {
  return (
    <section className="rounded-xl border bg-background">
      <div className="border-b px-5 py-4">
        <h3 className="text-sm font-semibold tracking-tight">
          Step 1 — Pick the event
        </h3>
        <p className="text-sm text-muted-foreground">
          Only events with pending registrations from your club are shown.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <CalendarDays className="mx-auto size-7 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">No pending registrations</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            All your club&apos;s registrations are already linked to a payment
            or there are none yet.
          </p>
        </div>
      ) : (
        <ul className="grid gap-2 p-4">
          {events.map((event) => {
            const active = event.id === eventId;
            return (
              <li key={event.id}>
                <button
                  type="button"
                  onClick={() => onChange(event.id)}
                  disabled={disabled}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg border bg-background px-4 py-3 text-left transition-colors hover:bg-muted/40",
                    active && "border-foreground/40 ring-1 ring-foreground/10",
                  )}
                >
                  <div>
                    <p className="font-medium">{event.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {event.pending_count} pending registration
                      {event.pending_count === 1 ? "" : "s"}
                    </p>
                  </div>
                  {active ? (
                    <CheckCircle2 className="size-5 text-foreground" />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

// ---------- Step 2 ----------

function Step2({
  eventName,
  regs,
  loading,
  selected,
  toggleReg,
  selectAll,
  runningTotal,
}: {
  eventName: string;
  regs: PendingRegistrationOption[];
  loading: boolean;
  selected: Set<string>;
  toggleReg: (id: string, checked: boolean) => void;
  selectAll: (checked: boolean) => void;
  runningTotal: number;
}) {
  const allSelected = regs.length > 0 && regs.every((r) => selected.has(r.id));

  return (
    <section className="rounded-xl border bg-background">
      <div className="border-b px-5 py-4">
        <h3 className="text-sm font-semibold tracking-tight">
          Step 2 — Pick registrations
        </h3>
        <p className="text-sm text-muted-foreground">
          {eventName} — {regs.length} pending registration
          {regs.length === 1 ? "" : "s"} from your club.
        </p>
      </div>

      {loading ? (
        <div className="px-6 py-12 text-center text-sm text-muted-foreground">
          <Loader2 className="mx-auto size-5 animate-spin" />
          <p className="mt-2">Loading…</p>
        </div>
      ) : regs.length === 0 ? (
        <div className="px-6 py-12 text-center text-sm text-muted-foreground">
          No payable registrations for this event.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[40px]">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={(v) => selectAll(v === true)}
                    aria-label="Select all"
                  />
                </TableHead>
                <TableHead>Member</TableHead>
                <TableHead>Tier</TableHead>
                <TableHead className="text-right">Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {regs.map((reg) => {
                const initials = reg.member_name
                  ? reg.member_name
                      .split(/\s+/)
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()
                  : "?";
                return (
                  <TableRow key={reg.id}>
                    <TableCell>
                      <Checkbox
                        checked={selected.has(reg.id)}
                        onCheckedChange={(v) => toggleReg(reg.id, v === true)}
                        aria-label={`Select ${reg.member_name ?? "member"}`}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <Avatar className="size-7">
                          <AvatarFallback className="text-[10px]">
                            {initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex min-w-0 flex-col leading-tight">
                          <span className="truncate font-medium">
                            {reg.member_name ?? "—"}
                          </span>
                          {reg.member_email ? (
                            <span className="truncate text-xs text-muted-foreground">
                              {reg.member_email}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {reg.is_early_bird ? (
                        <Badge
                          variant="outline"
                          className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        >
                          Early bird
                        </Badge>
                      ) : (
                        <Badge variant="outline">Regular</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {formatLKR(reg.unit_price)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <div className="flex items-center justify-end border-t bg-muted/20 px-5 py-3 text-sm">
        <span className="text-muted-foreground">Selected total</span>
        <span className="ml-2 font-semibold">{formatLKR(runningTotal)}</span>
      </div>
    </section>
  );
}

// ---------- Step 3 ----------

function Step3({
  details,
  setDetails,
  runningTotal,
  proofPath,
  proofName,
  uploading,
  onPickFile,
  onClearProof,
  disabled,
}: {
  details: DetailsState;
  setDetails: (next: DetailsState | ((d: DetailsState) => DetailsState)) => void;
  runningTotal: number;
  proofPath: string | null;
  proofName: string | null;
  uploading: boolean;
  onPickFile: () => void;
  onClearProof: () => void;
  disabled: boolean;
}) {
  const set = <K extends keyof DetailsState>(key: K, value: DetailsState[K]) =>
    setDetails((d) => ({ ...d, [key]: value }));

  const amountNum = Number(details.amount);
  const drift = Number.isFinite(amountNum) ? amountNum - runningTotal : 0;
  const overTolerance = Math.abs(drift) > PAYMENT_TOLERANCE_LKR;

  return (
    <section className="grid gap-5 rounded-xl border bg-background p-5">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Step 3 — Payment details
        </h3>
        <p className="text-sm text-muted-foreground">
          Enter what was paid, where, and upload the proof.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <Label htmlFor="amount">Amount paid (LKR)</Label>
          <Input
            id="amount"
            type="text"
            inputMode="decimal"
            value={details.amount}
            onChange={(e) => set("amount", e.target.value)}
            disabled={disabled}
          />
          <p
            className={cn(
              "text-xs",
              overTolerance ? "text-destructive" : "text-muted-foreground",
            )}
          >
            Selected total {formatLKR(runningTotal)}
            {drift !== 0
              ? overTolerance
                ? ` · drift ${drift > 0 ? "+" : ""}${drift.toFixed(2)} (exceeds ±${PAYMENT_TOLERANCE_LKR})`
                : ` · drift ${drift > 0 ? "+" : ""}${drift.toFixed(2)} (within ±${PAYMENT_TOLERANCE_LKR})`
              : ""}
          </p>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="method">Method</Label>
          <Select
            value={details.method}
            onValueChange={(v) => set("method", v as PaymentMethod)}
            disabled={disabled}
          >
            <SelectTrigger id="method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((m) => (
                <SelectItem key={m} value={m}>
                  {PAYMENT_METHOD_LABELS[m]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="reference">Reference / slip number</Label>
          <Input
            id="reference"
            value={details.reference}
            onChange={(e) => set("reference", e.target.value)}
            placeholder="BOC123456789"
            disabled={disabled}
          />
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="paid_at">Paid at</Label>
          <Input
            id="paid_at"
            type="datetime-local"
            value={details.paid_at}
            onChange={(e) => set("paid_at", e.target.value)}
            disabled={disabled}
          />
        </div>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor="notes">Notes (optional)</Label>
        <Textarea
          id="notes"
          rows={3}
          value={details.notes}
          onChange={(e) => set("notes", e.target.value)}
          placeholder="Anything you'd like the verifier to know."
          disabled={disabled}
        />
      </div>

      <div className="rounded-md border bg-muted/20 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid size-9 place-items-center rounded-md border bg-background">
              <FileText className="size-4" />
            </div>
            <div>
              <p className="text-sm font-medium">Proof of payment</p>
              <p className="text-xs text-muted-foreground">
                Image or PDF, up to 10 MB. Stored privately —
                only district officers can preview after upload.
              </p>
              {proofPath ? (
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                  Uploaded: {proofName ?? proofPath}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {proofPath ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClearProof}
                disabled={uploading || disabled}
              >
                Clear
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPickFile}
              disabled={uploading || disabled}
            >
              {uploading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="size-4" />
                  {proofPath ? "Replace" : "Upload"} proof
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------- Step 4 ----------

function Step4({
  eventName,
  selectedRegs,
  details,
  runningTotal,
  proofName,
}: {
  eventName: string;
  selectedRegs: PendingRegistrationOption[];
  details: DetailsState;
  runningTotal: number;
  proofName: string | null;
}) {
  return (
    <section className="grid gap-4 rounded-xl border bg-background p-5">
      <div>
        <h3 className="text-sm font-semibold tracking-tight">
          Step 4 — Review and submit
        </h3>
        <p className="text-sm text-muted-foreground">
          The selected registrations will move to <strong>submitted</strong>.
          They&apos;ll be unlocked again if a district officer rejects the
          payment.
        </p>
      </div>

      <div className="grid gap-3 rounded-lg border bg-muted/20 p-4 text-sm sm:grid-cols-2">
        <Cell label="Event" value={eventName} />
        <Cell
          label="Method"
          value={PAYMENT_METHOD_LABELS[details.method]}
        />
        <Cell label="Reference" value={details.reference || "—"} />
        <Cell label="Paid at" value={details.paid_at || "—"} />
        <Cell
          label="Coverage"
          value={`${selectedRegs.length} registration${selectedRegs.length === 1 ? "" : "s"}`}
        />
        <Cell label="Server total" value={formatLKR(runningTotal)} />
        <Cell label="Amount entered" value={formatLKR(details.amount || 0)} />
        <Cell label="Proof" value={<CreditCard className="inline size-3.5" />} />
      </div>

      {details.notes ? (
        <div className="rounded-md border bg-background p-3 text-sm">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Notes
          </p>
          <p className="mt-1 whitespace-pre-wrap">{details.notes}</p>
        </div>
      ) : null}

      <details className="rounded-md border bg-muted/10 p-3 text-sm">
        <summary className="cursor-pointer font-medium">
          Show selected registrations ({selectedRegs.length})
        </summary>
        <ul className="mt-2 grid gap-1">
          {selectedRegs.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between text-sm"
            >
              <span>{r.member_name ?? r.member_email ?? r.id}</span>
              <span className="text-muted-foreground">
                {r.is_early_bird ? "Early bird" : "Regular"} ·{" "}
                {formatLKR(r.unit_price)}
              </span>
            </li>
          ))}
        </ul>
      </details>

      {proofName ? (
        <p className="text-xs text-muted-foreground">
          Proof file: <span className="font-medium">{proofName}</span>
        </p>
      ) : null}
    </section>
  );
}

function Cell({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className="mt-0.5 text-sm font-medium">{value}</p>
    </div>
  );
}

function StepIndicator({ step }: { step: 1 | 2 | 3 | 4 }) {
  const labels = ["Event", "Registrations", "Details", "Review"] as const;
  return (
    <ol className="flex items-center gap-2 text-sm">
      {labels.map((label, idx) => {
        const id = (idx + 1) as 1 | 2 | 3 | 4;
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={cn(
                "grid size-6 place-items-center rounded-full border text-xs font-semibold",
                id === step
                  ? "border-foreground bg-foreground text-background"
                  : id < step
                    ? "border-foreground/30 bg-foreground/10 text-foreground"
                    : "border-border text-muted-foreground",
              )}
            >
              {id < step ? <CheckCircle2 className="size-3.5" /> : id}
            </span>
            <span
              className={cn(
                id === step ? "font-medium" : "text-muted-foreground",
              )}
            >
              {label}
            </span>
            {idx < labels.length - 1 ? (
              <span className="mx-2 h-px w-8 bg-border" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function randomSlug() {
  return Math.random().toString(36).slice(2, 10);
}
