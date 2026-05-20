import { EmailLayout } from "./Layout";

type Props = {
  payerName: string;
  eventName: string;
  amount: string;
  registrationCount: number;
};

export function PaymentVerified({
  payerName,
  eventName,
  amount,
  registrationCount,
}: Props) {
  const firstName = payerName.split(/\s+/)[0] ?? payerName;
  return (
    <EmailLayout
      preheader={`Payment for ${eventName} is verified.`}
    >
      <h1
        style={{
          margin: "0 0 8px",
          fontSize: 20,
          fontWeight: 600,
          letterSpacing: "-0.01em",
        }}
      >
        Verified — {firstName}, you&apos;re all set.
      </h1>
      <p style={{ margin: "0 0 16px", fontSize: 14, color: "#475569" }}>
        Your payment for <strong>{eventName}</strong> is verified.
      </p>

      <div
        style={{
          margin: "0 0 16px",
          padding: "12px 16px",
          background: "#ecfdf5",
          border: "1px solid #a7f3d0",
          borderRadius: 8,
          color: "#065f46",
          fontSize: 14,
        }}
      >
        <p style={{ margin: 0 }}>
          <strong>{registrationCount}</strong> member
          {registrationCount === 1 ? " is" : "s are"} now fully registered.
        </p>
        <p style={{ margin: "4px 0 0" }}>
          <strong>Amount confirmed:</strong> {amount}
        </p>
      </div>

      <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>
        Thanks for the smooth handover. See you at the event.
      </p>
    </EmailLayout>
  );
}
