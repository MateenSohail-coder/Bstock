// Shared branded HTML email templates.

const BRAND = "Aura";
const PRIMARY = "#7B2FF7";
const BG = "#0b0b14";
const SUPPORT_EMAIL = "support@auraaz.com";

function esc(s: unknown): string {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!
  ));
}

function wrap(title: string, bodyHtml: string, opts: { from_name?: string } = {}) {
  const brand = opts.from_name || BRAND;
  const now = new Date().toUTCString();
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111827">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 0">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06)">
        <tr><td style="background:${BG};padding:24px;text-align:center">
          <div style="display:inline-block;padding:10px 18px;background:${PRIMARY};color:#fff;font-weight:700;font-size:18px;letter-spacing:.5px;border-radius:8px">${esc(brand)}</div>
        </td></tr>
        <tr><td style="padding:28px 28px 8px 28px">
          <h1 style="margin:0 0 12px 0;font-size:20px;color:#111827">${esc(title)}</h1>
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:16px 28px 28px 28px;color:#6b7280;font-size:12px;line-height:1.5">
          <hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0">
          <p style="margin:0 0 6px 0">Sent: ${esc(now)}</p>
          <p style="margin:0">Need help? Contact <a href="mailto:${SUPPORT_EMAIL}" style="color:${PRIMARY};text-decoration:none">${SUPPORT_EMAIL}</a></p>
          <p style="margin:8px 0 0 0;color:#9ca3af">© ${new Date().getFullYear()} ${esc(brand)}. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function greet(p: Record<string, any>) {
  const name = p.display_name || p.user_name || p.name || (p.email ? String(p.email).split("@")[0] : "there");
  return `<p style="margin:0 0 14px 0">Hi ${esc(name)},</p>`;
}

function money(v: any): string {
  const n = Number(v);
  return isFinite(n) ? `$${n.toFixed(2)}` : String(v);
}

function cta(href: string, label: string): string {
  return `<p style="margin:18px 0"><a href="${esc(href)}" style="display:inline-block;background:${PRIMARY};color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;font-weight:600">${esc(label)}</a></p>`;
}

export function renderTemplate(
  key: string,
  subject: string,
  p: Record<string, any>,
  opts: { from_name?: string } = {},
): string {
  let body = "";
  switch (key) {
    case "welcome":
      body = `${greet(p)}
        <p>Welcome to ${esc(opts.from_name || BRAND)} — your account is ready.</p>
        ${p.user_code ? `<p>Your account ID: <strong>${esc(p.user_code)}</strong></p>` : ""}
        <p>You can now sign in, fund your wallet, and start your first cycle.</p>`;
      break;
    case "email_verification":
      body = `${greet(p)}
        <p>Please verify your email address to activate your account.</p>
        ${p.verify_url ? cta(p.verify_url, "Verify Email") : ""}`;
      break;
    case "password_reset":
      body = `${greet(p)}
        <p>We received a request to reset your password. This link expires in 30 minutes.</p>
        ${p.reset_url ? cta(p.reset_url, "Reset Password") : ""}
        <p style="color:#6b7280;font-size:13px">If you didn't request this, you can safely ignore this email.</p>`;
      break;
    case "deposit_submitted":
      body = `${greet(p)}
        <p>Your deposit request of <strong>${money(p.amount)}</strong> has been received and is pending review.</p>`;
      break;
    case "deposit_approved":
      body = `${greet(p)}
        <p>Good news — your deposit of <strong>${money(p.amount)}</strong> has been approved and credited to your balance.</p>`;
      break;
    case "deposit_rejected":
      body = `${greet(p)}
        <p>Your deposit of <strong>${money(p.amount)}</strong> was rejected.</p>
        ${p.note ? `<p>Reason: ${esc(p.note)}</p>` : ""}`;
      break;
    case "withdrawal_submitted":
      body = `${greet(p)}
        <p>Your withdrawal request of <strong>${money(p.amount)}</strong> to <code>${esc(p.wallet_address || "")}</code> is pending review.</p>`;
      break;
    case "withdrawal_approved":
      body = `${greet(p)}
        <p>Your withdrawal of <strong>${money(p.amount)}</strong> has been approved and sent.</p>`;
      break;
    case "withdrawal_rejected":
      body = `${greet(p)}
        <p>Your withdrawal of <strong>${money(p.amount)}</strong> was rejected and refunded to your balance.</p>
        ${p.note ? `<p>Reason: ${esc(p.note)}</p>` : ""}`;
      break;
    case "tier_submitted":
      body = `${greet(p)}
        <p>Your tier activation request (<strong>${esc(p.tier_id)}</strong>, ${money(p.amount)}) is pending admin review.</p>`;
      break;
    case "tier_approved":
      body = `${greet(p)}
        <p>Your <strong>${esc(p.tier_id)}</strong> tier is now active. Investment: ${money(p.amount)}.</p>`;
      break;
    case "tier_rejected":
      body = `${greet(p)}
        <p>Your tier activation request for <strong>${esc(p.tier_id)}</strong> was rejected.</p>`;
      break;
    case "cycle_completed":
      body = `${greet(p)}
        <p>Your <strong>${esc(p.tier_id)}</strong> cycle is complete and your capital has been returned to your balance.</p>`;
      break;
    case "plan_expired":
      body = `${greet(p)}
        <p>Your <strong>${esc(p.tier_id)}</strong> plan has expired because tasks were not completed within the 72-hour window.</p>
        ${p.reason ? `<p style="color:#6b7280">${esc(p.reason)}</p>` : ""}`;
      break;
    case "account_status":
      body = `${greet(p)}
        <p>Your account status has been updated: <strong>${esc(p.status)}</strong>.</p>
        ${p.note ? `<p>${esc(p.note)}</p>` : ""}`;
      break;
    case "support_update":
      body = `${greet(p)}
        <p>${esc(p.message || "There is an update on your support ticket.")}</p>`;
      break;
    case "test":
      body = `<p>This is a test email from ${esc(opts.from_name || BRAND)}.</p>
        <p>If you received this, your SMTP configuration is working correctly.</p>`;
      break;
    default:
      body = `${greet(p)}<p>${esc(subject)}</p>`;
  }
  return wrap(subject, body, opts);
}