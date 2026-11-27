import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { gsap } from 'gsap';
import { useI18n } from '../i18n/I18nProvider';
import { services, type ServiceId } from '../config/content';
import { formatPhone, isValidPhone, toE164 } from './phone';
import { submitBooking } from './submitBooking';
import { whatsappLink } from './whatsapp';
import { PREFILL_EVENT, type Prefill } from './prefill';
import { ArrowRight, Check, Spinner, WhatsApp } from '../components/Icons';

type ErrKey = 'name' | 'phone' | 'date' | 'consent' | 'network';
type Status = 'idle' | 'sending' | 'done';

const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

export function BookingForm() {
  const { t, lang } = useI18n();
  const uid = useId();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [service, setService] = useState<ServiceId | 'unsure'>('unsure');
  const [date, setDate] = useState('');
  const [comment, setComment] = useState('');
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ErrKey, true>>>({});
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const validate = () => {
    const e: Partial<Record<ErrKey, true>> = {};
    if (name.trim().length < 2) e.name = true;
    if (!isValidPhone(phone)) e.phone = true;
    if (date && date < todayISO()) e.date = true;
    if (!consent) e.consent = true;
    return e;
  };

  // live re-validation after the first submit attempt
  useEffect(() => {
    if (touched) setErrors(validate());
  }, [name, phone, date, consent, touched]);

  // prefill from service cards / pricing plans
  useEffect(() => {
    const on = (ev: Event) => {
      const d = (ev as CustomEvent<Prefill>).detail;
      if (d.service) setService(d.service);
      if (d.plan) {
        setService('unsure');
        setComment((c) => {
          const line = `${t.pricing.plans[d.plan!].name}`;
          return c.includes(line) ? c : c ? `${line}. ${c}` : line;
        });
      }
      setStatus((s) => (s === 'done' ? 'idle' : s));
    };
    window.addEventListener(PREFILL_EVENT, on);
    return () => window.removeEventListener(PREFILL_EVENT, on);
  }, [t]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const errs = validate();
    setErrors(errs);
    const first = (['name', 'phone', 'date', 'consent'] as ErrKey[]).find((k) => errs[k]);
    if (first) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${first}"]`)?.focus();
      return;
    }
    setStatus('sending');
    try {
      await submitBooking({ name: name.trim(), phone: toE164(phone), service, date, comment: comment.trim(), lang, source: location.href });
      setStatus('done');
    } catch {
      setErrors({ network: true });
      setStatus('idle');
    }
  };

  useEffect(() => {
    if (status === 'done' && doneRef.current) {
      gsap.fromTo(doneRef.current.children, { y: 18, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.9, ease: 'expo.out' });
      doneRef.current.focus();
    }
  }, [status]);

  const reset = () => {
    setName('');
    setPhone('');
    setDate('');
    setComment('');
    setConsent(false);
    setTouched(false);
    setErrors({});
    setService('unsure');
    setStatus('idle');
  };

  const serviceTitle = service !== 'unsure' ? t.services.items[service].title : undefined;
  const wa = whatsappLink(t.form.waText(serviceTitle));
  const id = (k: string) => `${uid}-${k}`;
  const err = (k: ErrKey) =>
    errors[k] ? (
      <p id={id(`${k}-err`)} className="mt-1.5 text-[12px] text-[#ffb4aa]" role="alert">
        {t.form.errors[k]}
      </p>
    ) : null;
  const label = 'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75';

  if (status === 'done') {
    return (
      <div ref={doneRef} tabIndex={-1} className="flex min-h-[520px] flex-col items-center justify-center px-4 py-10 text-center outline-none" aria-live="polite">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-white/10 text-leaf">
          <Check size={26} />
        </div>
        <h3 className="display mt-6 text-[44px]">{t.form.success.title}</h3>
        <p className="muted mt-3 max-w-[300px] text-[15px]">{t.form.success.text}</p>
        <div className="mt-8 flex w-full flex-col gap-3">
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa w-full">
            <WhatsApp size={16} /> {t.form.whatsapp}
          </a>
          <button type="button" onClick={reset} className="btn btn-ghost w-full">
            {t.form.success.again}
          </button>
        </div>
      </div>
    );
  }

  const sending = status === 'sending';

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} aria-busy={sending} className="flex flex-col gap-4">
      <h3 className="font-display text-[22px] font-bold uppercase tracking-[-0.01em]">{t.form.title}</h3>

      <div>
        <label htmlFor={id('name')} className={label}>
          {t.form.name}
        </label>
        <input
          id={id('name')}
          data-field="name"
          className="field"
          autoComplete="given-name"
          placeholder={t.form.namePh}
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? id('name-err') : undefined}
          maxLength={60}
          required
        />
        {err('name')}
      </div>

      <div>
        <label htmlFor={id('phone')} className={label}>
          {t.form.phone}
        </label>
        <input
          id={id('phone')}
          data-field="phone"
          className="field tabular-nums"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="+7 (7__) ___-__-__"
          value={phone}
          onChange={(e) => setPhone(formatPhone(e.target.value))}
          onFocus={() => !phone && setPhone('+7 (')}
          onBlur={() => phone === '+7 (' && setPhone('')}
          aria-invalid={!!errors.phone}
          aria-describedby={errors.phone ? id('phone-err') : undefined}
          required
        />
        {err('phone')}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={id('service')} className={label}>
            {t.form.service}
          </label>
          <select id={id('service')} className="field" value={service} onChange={(e) => setService(e.target.value as ServiceId | 'unsure')}>
            <option value="unsure">{t.form.serviceUnsure}</option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {t.services.items[s.id].title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={id('date')} className={label}>
            {t.form.date}
          </label>
          <input
            id={id('date')}
            data-field="date"
            className="field"
            type="date"
            min={todayISO()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            aria-invalid={!!errors.date}
            aria-describedby={errors.date ? id('date-err') : undefined}
          />
          {err('date')}
        </div>
      </div>

      <div>
        <label htmlFor={id('comment')} className={label}>
          {t.form.comment}
        </label>
        <textarea id={id('comment')} className="field" placeholder={t.form.commentPh} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
      </div>

      <div>
        <label className="group flex cursor-pointer items-start gap-3 text-[13px] leading-snug text-white/80">
          <input
            type="checkbox"
            data-field="consent"
            className="peer sr-only"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? id('consent-err') : undefined}
          />
          <span
            aria-hidden
            className={`mt-[1px] flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-colors duration-300 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#d9f99d] ${
              consent ? 'border-white bg-white text-graphite' : errors.consent ? 'border-[#ffb4aa]' : 'border-white/40 group-hover:border-white/70'
            }`}
          >
            {consent && <Check size={12} />}
          </span>
          <span>{t.form.consent}</span>
        </label>
        {err('consent')}
      </div>

      {err('network')}

      <div className="mt-1 flex flex-col gap-3">
        <button type="submit" className="btn btn-solid h-[52px] w-full" disabled={sending}>
          {sending ? (
            <>
              <Spinner /> {t.form.sending}
            </>
          ) : (
            <>
              {t.form.submit} <ArrowRight />
            </>
          )}
        </button>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-wa h-[52px] w-full">
          <WhatsApp size={16} /> {t.form.whatsapp}
        </a>
      </div>
    </form>
  );
}
