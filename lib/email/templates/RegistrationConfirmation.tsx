import { EmailLayout } from "./Layout";

type Props = {
  memberName: string;
  eventName: string;
  eventDate: string; // already formatted for Asia/Colombo display
  eventTime?: string | null;
  location?: string | null;
  clubName?: string | null;
  isEarlyBird: boolean;
  price: string; // already formatted with currency
  paymentStatus: string;
  confirmationMessage?: string | null;
};

const h1: React.CSSProperties = {
  margin: "0 0 8px",
  fontSize: 20,
  fontWeight: 600,
  letterSpacing: "-0.01em",
};

const lead: React.CSSProperties = {
  margin: "0 0 20px",
  fontSize: 14,
  color: "#475569",
};

const tableRow: React.CSSProperties = {
  padding: "10px 14px",
  borderBottom: "1px solid #e2e8f0",
  fontSize: 14,
};

const label: React.CSSProperties = {
  color: "#64748b",
  fontSize: 12,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  display: "block",
  marginBottom: 2,
};

const badgeEarly: React.CSSProperties = {
  display: "inline-block",
  padding: "2px 8px",
  borderRadius: 999,
  fontSize: 11,
  fontWeight: 600,
  letterSpacing: "0.04em",
  textTransform: "uppercase",
  background: "#dcfce7",
  color: "#166534",
  marginLeft: 6,
};

export function RegistrationConfirmation({
  memberName,
  eventName,
  eventDate,
  eventTime,
  location,
  clubName,
  isEarlyBird,
  price,
  paymentStatus,
  confirmationMessage,
}: Props) {
  const firstName = memberName.split(/\s+/)[0] ?? memberName;
  const preheader = `You're registered for ${eventName} — payment ${paymentStatus}.`;

  return (
    <EmailLayout preheader={preheader}>
      <h1 style={h1}>You&apos;re registered, {firstName}.</h1>
      <p style={lead}>
        Your club has registered you for <strong>{eventName}</strong>. Save the
        date and we&apos;ll see you there.
      </p>

      <div
        style={{
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          overflow: "hidden",
          marginBottom: 16,
        }}
      >
        <div style={tableRow}>
          <span style={label}>Event</span>
          <strong>{eventName}</strong>
        </div>
        <div style={tableRow}>
          <span style={label}>Date</span>
          {eventDate}
          {eventTime ? <span style={{ color: "#64748b" }}> · {eventTime}</span> : null}
        </div>
        {location ? (
          <div style={tableRow}>
            <span style={label}>Location</span>
            {location}
          </div>
        ) : null}
        {clubName ? (
          <div style={tableRow}>
            <span style={label}>Club</span>
            {clubName}
          </div>
        ) : null}
        <div style={tableRow}>
          <span style={label}>Ticket</span>
          {price}
          {isEarlyBird ? <span style={badgeEarly}>Early bird</span> : null}
        </div>
        <div style={{ ...tableRow, borderBottom: 0 }}>
          <span style={label}>Payment status</span>
          {paymentStatus}
        </div>
      </div>

      {confirmationMessage ? (
        <p
          style={{
            margin: "0 0 12px",
            padding: "12px 14px",
            background: "#f1f5f9",
            borderRadius: 8,
            fontSize: 14,
            color: "#334155",
          }}
        >
          {confirmationMessage}
        </p>
      ) : null}

      <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
        Questions? Reach out to your club officer.
      </p>
    </EmailLayout>
  );
}
