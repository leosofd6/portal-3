"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Papa from "papaparse";
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  Upload,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { commitMemberCsv } from "@/lib/actions/club-members";
import { memberCsvRowSchema } from "@/lib/validators/clubs";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

const REQUIRED_COLUMNS = ["name", "email", "nic"] as const;
const ALL_COLUMNS = ["name", "email", "nic", "dob", "mylci_id", "role"] as const;

type RowState = {
  index: number;
  raw: Record<string, string>;
  ok: boolean;
  error?: string;
};

type CommitRow =
  | { row: number; ok: true; userId: string }
  | { row: number; ok: false; error: string };

export function ImportForm({ clubId }: { clubId: string }) {
  const router = useRouter();
  const [rows, setRows] = useState<RowState[] | null>(null);
  const [headerWarning, setHeaderWarning] = useState<string | null>(null);
  const [committing, startTransition] = useTransition();
  const [commitResults, setCommitResults] = useState<CommitRow[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setCommitResults(null);
    setHeaderWarning(null);
    setRows(null);

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (result) => {
        const headers = result.meta.fields ?? [];
        const missing = REQUIRED_COLUMNS.filter((c) => !headers.includes(c));
        if (missing.length > 0) {
          toast.error(
            `CSV is missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`,
          );
          return;
        }

        const unknown = headers.filter(
          (h) => !ALL_COLUMNS.includes(h as (typeof ALL_COLUMNS)[number]),
        );
        if (unknown.length > 0) {
          setHeaderWarning(
            `Unknown columns will be ignored: ${unknown.join(", ")}`,
          );
        }

        const parsed: RowState[] = (result.data ?? []).map((raw, i) => {
          const normalized: Record<string, string> = {};
          for (const key of ALL_COLUMNS) {
            normalized[key] = (raw[key] ?? "").toString().trim();
          }
          const check = memberCsvRowSchema.safeParse(normalized);
          if (check.success) {
            return { index: i + 1, raw: normalized, ok: true };
          }
          return {
            index: i + 1,
            raw: normalized,
            ok: false,
            error: check.error.issues[0]?.message ?? "Invalid row",
          };
        });

        setRows(parsed);
      },
      error: (error) => {
        toast.error(`Could not parse CSV: ${error.message}`);
      },
    });
  }

  function onCommit() {
    if (!rows) return;
    const validRows = rows.filter((r) => r.ok).map((r) => r.raw);
    if (validRows.length === 0) {
      toast.error("Nothing to import — all rows failed validation.");
      return;
    }

    startTransition(async () => {
      const result = await commitMemberCsv(clubId, validRows);
      setCommitResults(
        result.results.map((r) =>
          r.ok
            ? { row: r.row, ok: true, userId: r.userId }
            : { row: r.row, ok: false, error: r.error },
        ),
      );
      if (result.succeeded > 0) {
        toast.success(
          `Imported ${result.succeeded} member${result.succeeded === 1 ? "" : "s"}`,
        );
        router.refresh();
      }
      if (result.failed > 0) {
        toast.error(`${result.failed} row${result.failed === 1 ? "" : "s"} failed`);
      }
    });
  }

  const validCount = rows?.filter((r) => r.ok).length ?? 0;
  const invalidCount = rows?.filter((r) => !r.ok).length ?? 0;

  return (
    <div className="grid gap-6">
      <section className="rounded-xl border bg-background p-6">
        <h2 className="text-base font-semibold tracking-tight">CSV format</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          One header row, then one member per row. Required columns:{" "}
          <code>name</code>, <code>email</code>, <code>nic</code>. Optional:{" "}
          <code>dob</code> (YYYY-MM-DD), <code>mylci_id</code>,{" "}
          <code>role</code>.
        </p>
        <div className="mt-3 overflow-x-auto rounded-md border bg-muted/30 p-3 text-xs font-mono">
          name,email,nic,dob,mylci_id,role
          <br />
          Jane Perera,jane@example.com,200012345678,2002-04-12,12345,Member
          <br />
          Kasun Silva,kasun@example.com,871234567V,,, Director
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Button
            onClick={() => fileRef.current?.click()}
            variant="outline"
            disabled={committing}
          >
            <Upload className="size-4" />
            {rows ? "Pick a different CSV" : "Pick CSV file"}
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={onPickFile}
          />
        </div>

        {headerWarning ? (
          <p className="mt-3 flex items-center gap-2 text-xs text-amber-600 dark:text-amber-400">
            <AlertCircle className="size-3.5" />
            {headerWarning}
          </p>
        ) : null}
      </section>

      {rows ? (
        <section className="rounded-xl border bg-background">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
            <div className="flex items-center gap-3">
              <h3 className="text-sm font-semibold tracking-tight">
                Preview ({rows.length} row{rows.length === 1 ? "" : "s"})
              </h3>
              <Badge
                variant="outline"
                className="border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              >
                {validCount} valid
              </Badge>
              {invalidCount > 0 ? (
                <Badge
                  variant="outline"
                  className="border-destructive/40 bg-destructive/10 text-destructive"
                >
                  {invalidCount} invalid
                </Badge>
              ) : null}
            </div>
            <Button
              onClick={onCommit}
              disabled={committing || validCount === 0}
            >
              {committing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Importing…
                </>
              ) : (
                <>
                  <FileUp className="size-4" />
                  Import {validCount} valid row{validCount === 1 ? "" : "s"}
                </>
              )}
            </Button>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[60px]">Row</TableHead>
                  <TableHead className="w-[100px]">Status</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>NIC</TableHead>
                  <TableHead>Issue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const committed = commitResults?.find((r) => r.row === row.index);
                  const wasCommitted = committed?.ok === true;
                  const commitFailed = committed?.ok === false;
                  return (
                    <TableRow
                      key={row.index}
                      className={cn(
                        !row.ok && "bg-destructive/5",
                        wasCommitted && "bg-emerald-500/5",
                      )}
                    >
                      <TableCell className="text-xs text-muted-foreground">
                        {row.index}
                      </TableCell>
                      <TableCell>
                        {wasCommitted ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                            <CheckCircle2 className="size-3.5" />
                            Imported
                          </span>
                        ) : commitFailed ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-destructive">
                            <XCircle className="size-3.5" />
                            Failed
                          </span>
                        ) : row.ok ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <CheckCircle2 className="size-3.5" />
                            Ready
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-destructive">
                            <XCircle className="size-3.5" />
                            Invalid
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm">
                        {row.raw.name || "—"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {row.raw.email || "—"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {row.raw.nic || "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {commitFailed
                          ? (committed as { error: string }).error
                          : row.error || ""}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
