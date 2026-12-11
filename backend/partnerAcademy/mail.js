/*
   Emami Partner Academy — email. Sent from a Microsoft 365 mailbox through Microsoft Graph (same app registration as the
   rest of Emami Apps, see ccbTeams.js), so it needs the Mail.Send application permission for the sender mailbox.

   Env: PA_MAIL_SENDER (e.g. partneracademy@emamigroup.com; falls back to NOTIFY_MAIL_SENDER), PA_MAIL_ENABLED ('false' turns
   sending off; every message is still written to the outbox). Every message goes through the outbox table first, so admins can
   see what was sent, skipped or failed (Settings -> Email outbox).
*/
const { graphToken } = require('../ccbTeams');

const SENDER = String(process.env.PA_MAIL_SENDER || process.env.NOTIFY_MAIL_SENDER || '').trim().toLowerCase();
const ENABLED = String(process.env.PA_MAIL_ENABLED || 'true').toLowerCase() !== 'false';
const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;

/** Reserved demo domains (RFC 2606 .example): never sent. */
const isDemoAddress = (e) => /\.example$/i.test(String(e || '').trim().split('@').pop() || '');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function configured() {
    return ENABLED && !!SENDER;
}

/** Branded HTML around plain-text paragraphs. Every value is escaped. */
function layout({ portal, heading, paragraphs = [], code = '', button = null, footer = '' }) {
    const ps = paragraphs.filter(Boolean).map((p) => `<p style="font-size:14px;line-height:1.6;color:#1F2340;margin:0 0 14px">${esc(p)}</p>`).join('');
    const codeBlock = code ? `<div style="margin:6px 0 20px;padding:16px;border-radius:12px;background:#F1F2FB;text-align:center;font-size:30px;letter-spacing:10px;font-weight:800;color:#2D2B78;font-family:Menlo,Consolas,monospace">${esc(code)}</div>` : '';
    const btn = button ? `<a href="${esc(button.url)}" style="display:inline-block;background:#4338CA;color:#fff;text-decoration:none;font-size:14px;font-weight:700;padding:11px 22px;border-radius:10px;margin:4px 0 18px">${esc(button.label)}</a>` : '';
    return `<div style="background:#F3F5FB;padding:28px 12px;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif">
<div style="max-width:540px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #E2E7F3">
<div style="height:4px;background:linear-gradient(90deg,#F97316,#6D4BD8,#4B2DB1)"></div>
<div style="padding:26px 28px 8px">
<div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#4338CA;font-weight:800;margin-bottom:6px">${esc(portal || 'Emami Partner Academy')}</div>
<h1 style="font-size:20px;color:#161B3A;margin:0 0 16px">${esc(heading)}</h1>
${ps}${codeBlock}${btn}
</div>
<div style="padding:14px 28px 22px;border-top:1px solid #EEF0F7;font-size:11.5px;color:#6B7280;line-height:1.5">${esc(footer || 'This is an automated message from Emami Limited. Please do not reply.')}</div>
</div></div>`;
}

/** Send one message. Returns { status: 'sent' | 'failed' | 'skipped', error }. Never throws. */
async function send({ to, cc = [], subject, html }) {
    const all = (Array.isArray(to) ? to : [to]).filter((e) => EMAIL_RE.test(String(e || '')));
    // demo learners (Load demo data) use reserved *.example domains and must never be emailed
    const recipients = all.filter((e) => !isDemoAddress(e));
    const ccList = (cc || []).filter((e) => EMAIL_RE.test(String(e || '')) && !isDemoAddress(e) && !recipients.includes(e));
    if (!recipients.length) return { status: 'skipped', error: all.length ? 'demo address' : 'No valid recipient.' };
    if (!ENABLED) return { status: 'skipped', error: 'Email is turned off on the server (PA_MAIL_ENABLED=false).' };
    if (!SENDER) return { status: 'skipped', error: 'No sender mailbox configured (PA_MAIL_SENDER).' };
    try {
        const res = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(SENDER)}/sendMail`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${await graphToken()}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: {
                    subject,
                    body: { contentType: 'HTML', content: html },
                    toRecipients: recipients.map((address) => ({ emailAddress: { address } })),
                    ccRecipients: ccList.map((address) => ({ emailAddress: { address } })),
                },
                saveToSentItems: false,
            }),
            signal: AbortSignal.timeout(20_000),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            const code = data?.error?.code || '';
            return {
                status: 'failed',
                error: (res.status === 403 || code === 'ErrorAccessDenied'
                    ? 'Microsoft 365 refused to send: the app registration needs the Mail.Send permission for the sender mailbox.'
                    : `Microsoft Graph ${res.status} ${code}: ${data?.error?.message || 'send failed'}`).slice(0, 400),
            };
        }
        return { status: 'sent', error: null };
    } catch (err) {
        return { status: 'failed', error: String(err.message || err).slice(0, 400) };
    }
}

module.exports = { configured, send, layout, esc, isDemoAddress, SENDER };
