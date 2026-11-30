'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CarTaxiFront,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  LockKeyhole,
  MapPin,
  Navigation,
  QrCode,
  ShieldCheck,
  Sparkles
} from 'lucide-react';
import { apiFetch } from '@/lib/api-client';
import { useGuestLang } from '@/lib/ux-helpers';
import { LANDING_COPY } from '@/lib/landing-copy';
import MinimalNav from '@/components/MinimalNav';
import BrandIdentity from '@/components/BrandIdentity';
import LangToggle from '@/components/ui/LangToggle';
import { ButtonLink } from '@/components/ui/Button';

const JOIN_PATH = '/join';
const FEATURE_ICONS = [MapPin, CarTaxiFront, ClipboardCheck, ShieldCheck];
const FEATURE_TONES = ['blue', 'coral', 'violet', 'green'];
const PROOF_ICONS = [CheckCircle2, Globe2, QrCode];

export default function HomePage() {
  const router = useRouter();
  const [lang] = useGuestLang();
  const t = LANDING_COPY[lang];

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('stay') === '1') {
      return;
    }
    apiFetch('/api/tourist/verify')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.activeSession?.tripId) {
          router.replace(`/trip?id=${encodeURIComponent(d.activeSession.tripId)}`);
        }
      })
      .catch(() => {});
  }, [router]);

  return (
    <main className="ltt-home" lang={lang === 'bn' ? 'bn' : 'en'}>
      <MinimalNav tripName="LTT BD" touristLabel="Group travel, in sync" />

      <section className="ltt-hero">
        <div className="ltt-hero-glow ltt-hero-glow-one" />
        <div className="ltt-hero-glow ltt-hero-glow-two" />
        <div className="ltt-hero-inner">
          <div className="ltt-hero-copy">
            <div className="ltt-hero-toprow">
              <div className="ltt-eyebrow ltt-eyebrow-light">
                <span className="ltt-eyebrow-dot" />
                {t.eyebrow}
              </div>
              <LangToggle tone="dark" />
            </div>
            <h1>
              {t.h1a} <span>{t.h1b}</span>
            </h1>
            <p className="ltt-hero-lede">{t.lede}</p>
            <div className="ltt-hero-actions">
              <ButtonLink href={JOIN_PATH} variant="light" size="lg">
                {t.join} <ArrowRight size={18} />
              </ButtonLink>
              <ButtonLink href="/admin" variant="outline-light" size="lg">
                {t.portal} <ArrowUpRight size={18} />
              </ButtonLink>
            </div>
            <div className="ltt-hero-proof">
              {t.proof.map((label, i) => {
                const Icon = PROOF_ICONS[i];
                return (
                  <span key={label}>
                    <Icon size={16} /> {label}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="ltt-preview-wrap" aria-label="Illustrative preview of the LTT BD group dashboard">
            <div className="ltt-preview-topline">
              <BrandIdentity variant="light" compact tagline="" className="ltt-preview-brand" />
              <span className="ltt-preview-label">{t.previewLabel}</span>
            </div>
            <div className="ltt-preview-card">
              <div className="ltt-preview-heading">
                <div>
                  <span className="ltt-preview-overline">{t.previewOverline}</span>
                  <h2>{t.previewTitle}</h2>
                  <p>{t.previewSub}</p>
                </div>
                <span className="ltt-preview-status is-live">
                  <span /> {t.live}
                </span>
              </div>
              <div className="ltt-preview-stats tabular-nums">
                <div>
                  <strong>42</strong>
                  <span>{t.stats[0]}</span>
                </div>
                <div>
                  <strong>39</strong>
                  <span>{t.stats[1]}</span>
                </div>
                <div>
                  <strong>{lang === 'bn' ? '১৮ মি' : '18m'}</strong>
                  <span>{t.stats[2]}</span>
                </div>
              </div>
              <div className="ltt-map-preview">
                <div className="ltt-map-grid" />
                <svg className="ltt-map-lines" viewBox="0 0 520 250" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M-20 190 C65 165 75 120 145 130 S245 205 300 160 410 90 545 110" />
                  <path d="M40 -20 C90 45 100 105 180 112 S280 85 340 25 430 15 490 70" />
                  <path d="M130 270 C175 210 180 180 235 150 S330 140 390 185 475 230 550 210" />
                  <path d="M270 -20 C255 35 260 88 300 130 S355 180 340 270" />
                  <path className="ltt-map-route" d="M92 170 C135 143 145 80 225 93 S322 165 394 104" />
                </svg>
                <div className="ltt-map-water" />
                <div className="ltt-map-pin ltt-map-pin-a"><span>R</span></div>
                <div className="ltt-map-pin ltt-map-pin-b"><span>N</span></div>
                <div className="ltt-map-pin ltt-map-pin-leader"><span>TL</span></div>
                <div className="ltt-map-meeting"><MapPin size={16} /></div>
                <div className="ltt-map-caption"><span className="ltt-map-caption-dot is-live" /> {t.meeting}</div>
              </div>
              <div className="ltt-preview-bottom">
                <div className="ltt-preview-people">
                  <span className="ltt-avatar ltt-avatar-blue">R</span>
                  <span className="ltt-avatar ltt-avatar-teal">N</span>
                  <span className="ltt-avatar ltt-avatar-purple">A</span>
                  <span className="ltt-avatar ltt-avatar-more">+39</span>
                </div>
                <div className="ltt-preview-bottom-copy">
                  <strong>{t.everyone}</strong>
                  <span>{t.everyoneSub}</span>
                </div>
                <Link href={JOIN_PATH} className="ltt-preview-arrow" aria-label={t.join}>
                  <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
            <div className="ltt-preview-note"><BadgeCheck size={14} /> Sample preview</div>
          </div>
        </div>
      </section>

      <section className="ltt-intro-strip">
        <div className="ltt-content-width ltt-intro-inner">
          <div>
            <span className="ltt-kicker">{t.introKicker}</span>
            <h2>{t.introH}</h2>
          </div>
          <p>{t.introP}</p>
        </div>
      </section>

      <section id="features" className="ltt-features-section">
        <div className="ltt-content-width">
          <div className="ltt-section-heading">
            <div>
              <span className="ltt-kicker">{t.featKicker}</span>
              <h2>{t.featH}</h2>
            </div>
            <p>{t.featP}</p>
          </div>
          <div className="ltt-feature-grid">
            {t.features.map((f, i) => {
              const Icon = FEATURE_ICONS[i];
              return (
                <article className={`ltt-feature-card ltt-feature-${FEATURE_TONES[i]}`} key={f.title}>
                  <div className="ltt-feature-icon"><Icon size={22} strokeWidth={2.1} /></div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                  <span className="ltt-feature-line" />
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="ltt-dual-section">
        <div className="ltt-content-width">
          <div className="ltt-dual-grid">
            <div className="ltt-dual-card is-tourist">
              <div className="ltt-dual-badge"><Sparkles size={14} /> {t.travellersBadge}</div>
              <h3>{t.travellersH}</h3>
              <p>{t.travellersP}</p>
              <ul className="ltt-dual-list">
                {t.travellers.map((item) => (
                  <li key={item}><CheckCircle2 size={17} /> <span>{item}</span></li>
                ))}
              </ul>
              <ButtonLink href={JOIN_PATH} variant="primary">
                {t.join} <ArrowRight size={16} />
              </ButtonLink>
            </div>
            <div className="ltt-dual-card is-agency">
              <div className="ltt-dual-badge is-emerald"><Building2 size={14} /> {t.agencyBadge}</div>
              <h3>{t.agencyH}</h3>
              <p>{t.agencyP}</p>
              <ul className="ltt-dual-list">
                {t.agency.map((item) => (
                  <li key={item}><CheckCircle2 size={17} /> <span>{item}</span></li>
                ))}
              </ul>
              <ButtonLink href="/admin" variant="secondary">
                {t.portal} <ArrowUpRight size={16} />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <section className="ltt-how-section">
        <div className="ltt-content-width ltt-how-layout">
          <div className="ltt-how-copy">
            <span className="ltt-kicker ltt-kicker-light">{t.howKicker}</span>
            <h2>{t.howH}</h2>
            <p>{t.howP}</p>
          </div>
          <div className="ltt-step-list">
            {t.steps.map((step, i) => (
              <div className="ltt-step" key={step.title}>
                <span className="ltt-step-number tabular-nums">0{i + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="ltt-trust-section">
        <div className="ltt-content-width ltt-trust-card">
          <div className="ltt-trust-icon"><LockKeyhole size={24} /></div>
          <div className="ltt-trust-copy">
            <span className="ltt-kicker">{t.trustKicker}</span>
            <h2>{t.trustH}</h2>
            <p>{t.trustP}</p>
          </div>
          <div className="ltt-trust-points">
            {t.trust.map((p) => (
              <div key={p}><CheckCircle2 size={18} /> {p}</div>
            ))}
          </div>
        </div>
      </section>

      <section className="ltt-final-cta">
        <div className="ltt-content-width ltt-final-cta-inner">
          <div>
            <span className="ltt-kicker ltt-kicker-light">{t.ctaKicker}</span>
            <h2>{t.ctaH}</h2>
            <p>{t.ctaP}</p>
          </div>
          <div className="ltt-final-cta-actions">
            <ButtonLink href={JOIN_PATH} variant="light" size="lg">
              {t.join} <ArrowRight size={18} />
            </ButtonLink>
            <ButtonLink href="/admin" variant="outline-light" size="lg">
              {t.portal} <ArrowUpRight size={18} />
            </ButtonLink>
          </div>
          <div className="ltt-cta-decoration"><Navigation size={150} strokeWidth={0.7} /></div>
        </div>
      </section>

      <footer className="ltt-footer">
        <div className="ltt-content-width ltt-footer-inner">
          <Link href="/" className="ltt-footer-brand" aria-label="LTT BD home">
            <BrandIdentity variant="light" tagline="" compact />
          </Link>
          <p>{t.footerP}</p>
          <div className="ltt-footer-links">
            <Link href={JOIN_PATH}>{t.join}</Link>
            <Link href="/admin">{t.portal}</Link>
            <Link href="/#features">{t.footerFeatures}</Link>
          </div>
          <span className="ltt-footer-copy">© {new Date().getFullYear()} LTT BD</span>
        </div>
      </footer>
    </main>
  );
}
