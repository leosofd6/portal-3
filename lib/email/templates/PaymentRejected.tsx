import { EmailLayout } from "./Layout";

type Props = {
  payerName: string;
  eventName: string;
  amount: string;
  reason: string;
  resubmitUrl: string;
};

export function PaymentRejected({
  payerName,
  eventName,
  amount,
  reason,
  resubmitUrl,
}: Props) {
  const firstName = payerName.split(/\s+/)[0] ?? payerName;
  return (
    <EmailLayout
      preheader={`Payment for ${eventName} needs another look.`}
    >
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: 20,
          fontWeight: 600,
          letterSpacing: "-0.01em",
        }}
      >
        {firstName}, your payment needs a re-submit.
      </h1>
      <p style={{ margin: "0 0 16px", fontSize: 14, color: "#475569" }}>
        We couldn&apos;t verify the payment of{" "}
        <strong>{amount}</strong> for <strong>{eventName}</strong>.
      </p>

      <div
        style={{
          margin: "0 0 16px",
          padding: "12px 16px",
          background: "#fef2f2",
          border: "1px solid #fecaca",
          borderRadius: 8,
          color: "#7f1d1d",
          fontSize: 14,
        }}
      >
        <p style={{ margin: "0 0 4px", fontWeight: 600 }}>Reason</p>
        <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{reason}</p>
      </div>

      <p style={{ margin: "0 0 12px", fontSize: 14, color: "#475569" }}>
        Your registrations went back to <em>pending</em>. Re-upload the
        corrected proof to keep your members&apos; spots secured.
      </p>

      <p style={{ margin: 0 }}>
        <a
          href={resubmitUrl}
          style={{
            display: "inline-block",
            padding: "10px 16px",
            background: "#0f172a",
            color: "#f8fafc",
            borderRadius: 6,
            fontSize: 14,
            fontWeight: 500,
            textDecoration: "none",
          }}
        >
          Re-submit payment
        </a>
      </p>
    </EmailLayout>
  );
}
