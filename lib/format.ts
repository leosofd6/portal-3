import { format } from "date-fns";
import { toZonedTime } from "date-fns-tz";

export const DISTRICT_TIMEZONE = "Asia/Colombo";

// Format an ISO UTC string as Asia/Colombo wall time.
export function formatColombo(
  iso: string | null | undefined,
  pattern = "d MMM yyyy, h:mm a",
): string {
  if (!iso) return "—";
  try {
    const zoned = toZonedTime(iso, DISTRICT_TIMEZONE);
    return format(zoned, pattern);
  } catch {
    return iso;
  }
}

export function formatColomboDate(iso: string | null | undefined): string {
  return formatColombo(iso, "d MMM yyyy");
}

export function formatLKR(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(n)) return "—";
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    maximumFractionDigits: 2,
  }).format(n);
}
