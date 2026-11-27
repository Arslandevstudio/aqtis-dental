/**
 * Brand & contacts. Change anything here — components read only from this file
 * and from the dictionaries in src/i18n.
 */
export const site = {
  /** Clinic name: used in the logo, titles, footer, WhatsApp text */
  name: 'AQ TIS',
  /** Public URL (for Open Graph / canonical). */
  url: 'https://aqtis.kz',

  phone: {
    display: '+7 (701) 350-44-88',
    href: 'tel:+77013504488',
  },
  /** WhatsApp number in international format, digits only */
  whatsapp: '77013504488',
  email: 'hello@aqtis.kz',
  /** Link that opens the address in maps (2GIS / Google / Yandex) */
  mapUrl: 'https://2gis.kz/almaty/search/%D0%90%D0%BB%D1%8C-%D0%A4%D0%B0%D1%80%D0%B0%D0%B1%D0%B8%2077%2F8',
  instagram: 'https://instagram.com/',

  /** Default language. 'ru' | 'kk' */
  defaultLang: 'ru' as const,
};

export type Lang = 'ru' | 'kk';
export const LANGS: Lang[] = ['ru', 'kk'];
