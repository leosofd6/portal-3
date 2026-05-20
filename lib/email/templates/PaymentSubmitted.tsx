import { EmailLayout } from "./Layout";

type Props = {
  payerName: string;
  eventName: string;
  amount: string; // pre-formatted with currency
  registrationCount: number;
  reference: string;
};

export function PaymentSubmitted({
  payerName,
  eventName,
  amount,
  registrationCount,
  reference,
}: Props) {
  const firstName = payerName.split(/\s+/)[0] ?? payerName;
  return (
    <EmailLayout
      preheader={`We received your payment proof for ${eventName}.`}
    >
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: 20,
          fontWeight: 600,
          letterSpacing: "-0.01em",
        }}
      >
        Payment received, {firstName}.
      </h1>
      <p style={{ margin: "0 0 16px", fontSize: 14, color: "#475569" }}>
        We&apos;ve received your payment proof for{" "}
        <strong>{eventName}</strong>:
      </p>

      <ul
        style={{
          margin: "0 0 16px",
          padding: "12px 16px",
          background: "#f1f5f9",
          borderRadius: 8,
          listStyle: "none",
          fontSize: 14,
          lineHeight: 1.8,
        }}
      >
        <li>
          <strong>Amount:</strong> {amount}
        </li>
        <li>
          <strong>Covering:</strong> {registrationCount} registration
          {registrationCount === 1 ? "" : "s"}
        </li>
        <li>
          <strong>Reference:</strong> {reference}
        </li>
      </ul>

      <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>
        A district officer will review and confirm shortly. You&apos;ll get
        another email when it&apos;s verified — or when we need anything
        clarified.
      </p>
    </EmailLayout>
  );
}
