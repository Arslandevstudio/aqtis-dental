import { useRef } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { site } from '../config/site';
import { useSmoothScroll } from '../scroll/SmoothScroll';
import { RevealText, FadeUp } from '../components/motion';
import { ArrowUp, WhatsApp } from '../components/Icons';
import { whatsappLink } from '../booking/whatsapp';
import { Logo } from '../components/Nav';

/** Final screen: the hero scene returns, with a quiet sign-off and a smooth way back up */
export function Footer() {
  const { t } = useI18n();
  const { scrollTo } = useSmoothScroll();
  const year = new Date().getFullYear();
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <footer id="footer" className="relative flex h-[100svh] min-h-[600px] flex-col justify-end pb-3 md:pb-5">
      <div className="container-x">
        <RevealText as="p" lines={t.footer.tagline} className="display text-[clamp(35px,11.4vw,72px)] drop-shadow-[0_2px_30px_rgba(0,20,40,0.2)] md:text-[min(7.4vw,13vh)]" />
        <FadeUp as="p" className="eyebrow mt-5 text-white/85">
          {t.footer.meaning}
        </FadeUp>

        <div className="glass-dark mt-8 flex flex-col gap-5 rounded-[24px] p-5 md:mt-12 md:flex-row md:items-center md:justify-between md:rounded-full md:py-3 md:pl-7 md:pr-3">
          <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-6">
            <Logo />
            <p className="text-[11.5px] text-white/60">
              © {year} {site.name}. {t.footer.rights}
            </p>
            <p className="text-[11.5px] text-white/60">{t.footer.license}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => dialog.current?.showModal()} className="px-3 py-2 text-[11.5px] text-white/70 underline-offset-4 hover:text-white hover:underline">
              {t.footer.privacy}
            </button>
            <a href={site.phone.href} className="px-3 py-2 text-[12px] tabular-nums text-white/85 hover:text-white">
              {site.phone.display}
            </a>
            <a href={whatsappLink(t.form.waText())} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-white/90 transition-colors hover:bg-[#25d366] hover:text-[#06210f]">
              <WhatsApp size={17} />
            </a>
            <button type="button" onClick={() => scrollTo(0, { duration: 2.6 })} className="btn btn-outline h-11" aria-label={t.a11y.toTop}>
              {t.footer.toTop} <ArrowUp />
            </button>
          </div>
        </div>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="privacy-title"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="glass-dark fixed m-auto w-[min(560px,calc(100vw-32px))] p-7 text-white backdrop:bg-black/50 backdrop:backdrop-blur-sm md:p-9"
      >
        <h2 id="privacy-title" className="font-display text-[22px] font-extrabold uppercase tracking-[-0.01em]">
          {t.footer.privacy}
        </h2>
        <div className="mt-5 flex flex-col gap-3 text-[14px] leading-relaxed text-white/80">
          {t.footer.privacyText.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <form method="dialog" className="mt-7">
          <button className="btn btn-solid">{t.footer.close}</button>
        </form>
      </dialog>
    </footer>
  );
}
