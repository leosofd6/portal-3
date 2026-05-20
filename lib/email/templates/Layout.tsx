import type { ReactNode } from "react";

// Plain JSX email layout. Resend can render React components directly via
// the `react` prop, no extra dependency required. Keep styles inline because
// most email clients ignore <style> tags.

const wrapper: React.CSSProperties = {
  margin: 0,
  padding: "32px 16px",
  backgroundColor: "#f6f7f9",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  color: "#0f172a",
  lineHeight: 1.5,
};

const container: React.CSSProperties = {
  maxWidth: 560,
  margin: "0 auto",
  background: "#ffffff",
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  overflow: "hidden",
};

const header: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  padding: "20px 24px",
  borderBottom: "1px solid #e2e8f0",
  background: "#0f172a",
  color: "#f8fafc",
};

const logo: React.CSSProperties = {
  display: "inline-block",
  width: 32,
  height: 32,
  borderRadius: 6,
  background: "#f8fafc",
  color: "#0f172a",
  fontSize: 12,
  fontWeight: 600,
  textAlign: "center",
  lineHeight: "32px",
  letterSpacing: "0.02em",
};

const body: React.CSSProperties = {
  padding: "24px",
};

const footer: React.CSSProperties = {
  padding: "16px 24px 24px",
  fontSize: 12,
  color: "#64748b",
  borderTop: "1px solid #e2e8f0",
};

export function EmailLayout({
  preheader,
  children,
}: {
  preheader?: string;
  children: ReactNode;
}) {
  return (
    <div style={wrapper}>
      {preheader ? (
        // Preheader: hidden text picked up by mail clients as preview.
        <div
          style={{
            display: "none",
            overflow: "hidden",
            lineHeight: 1,
            opacity: 0,
            maxHeight: 0,
            maxWidth: 0,
          }}
        >
          {preheader}
        </div>
      ) : null}

      <div style={container}>
        <div style={header}>
          <span style={logo}>D6</span>
          <strong style={{ fontSize: 14, letterSpacing: "0.01em" }}>
            Leo District 306 D6
          </strong>
        </div>
        <div style={body}>{children}</div>
        <div style={footer}>
          You&apos;re receiving this because your club registered you for a
          district event. Reply to your club officer if anything looks wrong.
        </div>
      </div>
    </div>
  );
}
