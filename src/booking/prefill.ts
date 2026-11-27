import type { PlanId, ServiceId } from '../config/content';

export type Prefill = { service?: ServiceId; plan?: PlanId };
export const PREFILL_EVENT = 'aqtis:prefill';

/** Ask the booking form to preselect a service / plan (form listens for this event) */
export function requestBooking(detail: Prefill) {
  window.dispatchEvent(new CustomEvent<Prefill>(PREFILL_EVENT, { detail }));
}
