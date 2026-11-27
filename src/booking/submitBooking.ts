import type { ServiceId } from '../config/content';
import type { Lang } from '../config/site';

export type BookingPayload = {
  name: string;
  /** E.164, e.g. +77013504488 */
  phone: string;
  service: ServiceId | 'unsure';
  /** YYYY-MM-DD or empty */
  date: string;
  comment: string;
  lang: Lang;
  /** page the request came from (for analytics) */
  source: string;
};

/**
 * Sends a booking request.
 *
 * TODO: connect a real channel. Two common options:
 *  1) Telegram bot — create a tiny serverless function (e.g. /api/booking on Vercel) that calls
 *     https://api.telegram.org/bot<TOKEN>/sendMessage with chat_id + formatted text.
 *     Never expose the bot token in the browser: keep it in the function's env vars.
 *  2) CRM (amoCRM / Bitrix24 / Altegio) — POST the payload to their webhook from the same function.
 * Then replace the stub below with:
 *   const res = await fetch('/api/booking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
 *   if (!res.ok) throw new Error(await res.text());
 */
export async function submitBooking(payload: BookingPayload): Promise<{ ok: true }> {
  await new Promise((r) => setTimeout(r, 1100));
  if (import.meta.env.DEV) console.info('[submitBooking] stub payload:', payload);
  return { ok: true };
}
