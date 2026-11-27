/**
 * Structured content: numbers, prices, images, people.
 * All human-readable text lives in src/i18n/{ru,kk}.ts under the same ids.
 */

export type ServiceId = 'implant' | 'whitening' | 'veneers' | 'rootcanal' | 'hygiene' | 'aligners';
export type PlanId = 'basic' | 'complete' | 'signature';
export type RoleId = 'lead' | 'aesthetic' | 'surgeon' | 'coordinator';

export const services: { id: ServiceId; image: string; priceFrom: number }[] = [
  { id: 'implant', image: '/images/service-implant.webp', priceFrom: 280000 },
  { id: 'whitening', image: '/images/service-whitening.webp', priceFrom: 95000 },
  { id: 'veneers', image: '/images/service-veneers.webp', priceFrom: 180000 },
  { id: 'rootcanal', image: '/images/service-rootcanal.webp', priceFrom: 60000 },
  { id: 'hygiene', image: '/images/service-hygiene.webp', priceFrom: 30000 },
  { id: 'aligners', image: '/images/service-aligners.webp', priceFrom: 950000 },
];

export const plans: { id: PlanId; price: number; from?: boolean; featured?: boolean }[] = [
  { id: 'basic', price: 45000 },
  { id: 'complete', price: 180000, featured: true },
  { id: 'signature', price: 1450000, from: true },
];

export const stats: { id: 'happy' | 'years' | 'smiles'; value: number; suffix: string }[] = [
  { id: 'happy', value: 98, suffix: '%' },
  { id: 'years', value: 12, suffix: '+' },
  { id: 'smiles', value: 5000, suffix: '+' },
];

export const team: { id: RoleId; name: string; years?: number }[] = [
  { id: 'lead', name: 'Айгерим Сейткали', years: 18 },
  { id: 'aesthetic', name: 'Дмитрий Ковалёв', years: 11 },
  { id: 'surgeon', name: 'Ержан Абдрахманов', years: 14 },
  { id: 'coordinator', name: 'Анна Ли' },
];

export const images = {
  team: '/images/team.webp',
  interior: '/images/clinic-interior.webp',
  fallbackHero: '/fallback/hero.webp',
};

/** Format tenge: 45000 → "45 000 ₸" (thin no-break spaces) */
export function formatTenge(v: number) {
  return v.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₸';
}
