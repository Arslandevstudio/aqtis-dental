import { site } from '../config/site';

/** wa.me link with a ready-made message */
export function whatsappLink(text: string): string {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}
