// Transactional email via Resend. With no API key, the link is logged instead.
function maskEmail(email: string): string {
  const [user, domain] = email.split('@');
  return `${user.slice(0, 2)}***@${domain}`;
}

export async function sendReportEmail(to: string, reportUrl: string, fetchFn: typeof fetch = fetch): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? 'TokenTrim <onboarding@resend.dev>';

  if (!key) {
    console.info(`[email] RESEND_API_KEY not set. Would send report link to ${maskEmail(to)}: ${reportUrl}`);
    return false;
  }

  const res = await fetchFn('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${key}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Your TokenTrim savings report',
      text: `Your LLM savings report is ready: ${reportUrl}`,
      html: `<p>Your LLM savings report is ready.</p><p><a href="${reportUrl}">View your report</a></p>`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  return res.ok;
}
