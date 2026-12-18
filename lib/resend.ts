import { Resend } from 'resend';

let resendInstance: Resend | null = null;

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  if (!resendInstance) {
    resendInstance = new Resend(key);
  }
  return resendInstance;
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to?: string;
  subject: string;
  html: string;
}): Promise<void> {
  const client = getResend();
  const recipient = to || process.env.ADMIN_EMAIL;
  if (!client || !recipient) return;

  const from =
    process.env.RESEND_FROM_EMAIL || 'UloFind <noreply@ulofind.fintigen.com>';

  try {
    await client.emails.send({
      from,
      to: recipient,
      subject,
      html,
    });
  } catch (err) {
    console.warn('[Resend] Email delivery skipped or failed:', err);
  }
}
