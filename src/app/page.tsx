'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api-client';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  CarTaxiFront,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Globe2,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Navigation,
  QrCode,
  Radio,
  ShieldCheck,
  Sparkles,
  Users
} from 'lucide-react';
import MinimalNav from '@/components/MinimalNav';
import BrandIdentity from '@/components/BrandIdentity';

const JOIN_PATH = '/join';

const features = [
  {
    icon: MapPin,
    title: 'Always-on live group radar',
    description: 'Every verified traveller sees the tour leader, coach meeting points, and fellow group members on one live map—no lost companions.',
    tone: 'blue'
  },
  {
    icon: CarTaxiFront,
    title: 'Multilingual Show-to-Taxi & Wallet',
    description: 'One-tap fullscreen hotel cards in the local language, offline flight & hotel details, and a built-in BDT currency helper.',
    tone: 'coral'
  },
  {
    icon: ClipboardCheck,
    title: '30-second digital roll calls',
    description: 'Run instant coach headcounts, manage passenger rosters up to 200 pax, broadcast announcements, and track arrivals in real time.',
    tone: 'violet'
  },
  {
    icon: ShieldCheck,
    title: 'Instant SOS & direct leader chat',
    description: 'Raise a help alert with exact GPS coordinates in seconds, or message the group and tour leader with one-tap quick replies.',
    tone: 'green'
  }
];

const steps = [
  {
    number: '01',
    title: 'Create your tour & upload roster',
    text: 'Import your Excel or CSV passenger list in seconds, add hotel/flight essentials, and assign tour leaders.'
  },
  {
    number: '02',
    title: 'Share one QR poster or WhatsApp link',
    text: 'No App Store download needed. Only passengers whose name and phone or passport match your roster can enter.'
  },
  {
    number: '03',
    title: 'Travel together in total sync',
    text: 'Keep everyone connected on the live map, run fast bus roll calls, and respond instantly if anyone needs help.'
  }
];

const touristBenefits = [
  'Zero app download — opens straight from WhatsApp or QR',
  'Always see your tour leader, group, and next bus stop',
  'One-tap Show-to-Taxi card in Malay, Thai, Arabic & Bangla',
  'Offline Trip Essentials with hotel, flights & BDT converter',
  'Switch between English and বাংলা anytime'
];

const agencyBenefits = [
  'Replace chaotic 100-person WhatsApp groups with one calm hub',
  'Cut coach boarding delays from 15 minutes to 30 seconds',
  'Closed roster-verified access — zero outsiders allowed',
  'Live Operations Dashboard across all active departures',
  'Export safe CSVs, QR welcome posters, and executive BI reports'
];

export default function HomePage() {
  const router = useRouter();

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
    <main className="ltt-home">
      <MinimalNav tripName="LTT BD" touristLabel="Group travel, in sync" />

      {/* World-class Hero */}
      <section className="ltt-hero">
        <div className="ltt-hero-glow ltt-hero-glow-one" />
        <div className="ltt-hero-glow ltt-hero-glow-two" />
        <div className="ltt-hero-inner">
          <div className="ltt-hero-copy">
            <div className="ltt-eyebrow ltt-eyebrow-light">
              <span className="ltt-eyebrow-dot" />
              THE OPERATING SYSTEM FOR GROUP TOURS
            </div>
            <h1>
              Every traveller connected. <span>Every departure in sync.</span>
            </h1>
            <p className="ltt-hero-lede">
              The zero-download live companion for tour agencies and travellers—bringing your group map, coach roll calls, hotel taxi cards, and instant leader support into one calm space.
            </p>
            <div className="ltt-hero-actions">
              <Link href={JOIN_PATH} className="ltt-button ltt-button-primary">
                Join your trip <ArrowRight size={17} />
              </Link>
              <Link href="/admin" className="ltt-button ltt-button-ghost">
                Operations portal <ArrowUpRight size={17} />
              </Link>
            </div>
            <div className="ltt-hero-proof">
              <span><CheckCircle2 size={15} /> Roster-verified group access</span>
              <span><Globe2 size={15} /> English &amp; বাংলা ready</span>
              <span><QrCode size={15} /> Zero app-store download</span>
            </div>
          </div>

          <div className="ltt-preview-wrap" aria-label="Illustrative preview of the LTT BD group dashboard">
            <div className="ltt-preview-topline">
              <BrandIdentity variant="light" compact tagline="" className="ltt-preview-brand" />
              <span className="ltt-preview-label">LIVE TOUR COMPANION</span>
            </div>
            <div className="ltt-preview-card">
              <div className="ltt-preview-heading">
                <div>
                  <span className="ltt-preview-overline">ROSTER-LOCKED GROUP VIEW</span>
                  <h2>Malaysia Discovery Tour</h2>
                  <p>Kuala Lumpur · Coach A &amp; Coach B</p>
                </div>
                <span className="ltt-preview-status is-live"><span /> Live sync</span>
              </div>
              <div className="ltt-preview-stats">
                <div><strong>42</strong><span>Verified Pax</span></div>
                <div><strong>39</strong><span>On Live Map</span></div>
                <div><strong>18m</strong><span>Next Bus</span></div>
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
                <div className="ltt-map-pin ltt-map-pin-c"><span>TL</span></div>
                <div className="ltt-map-meeting"><MapPin size={15} /></div>
                <div className="ltt-map-caption"><span className="ltt-map-caption-dot is-live" /> Petronas Lobby · Meeting Point</div>
              </div>
              <div className="ltt-preview-bottom">
                <div className="ltt-preview-people">
                  <span className="ltt-avatar ltt-avatar-blue">R</span>
                  <span className="ltt-avatar ltt-avatar-teal">N</span>
                  <span className="ltt-avatar ltt-avatar-purple">A</span>
                  <span className="ltt-avatar ltt-avatar-more">+39</span>
                </div>
                <div className="ltt-preview-bottom-copy">
                  <strong>Everyone accounted for</strong>
                  <span>Live radar · Taxi card · Offline hotel info</span>
                </div>
                <Link href={JOIN_PATH} className="ltt-preview-arrow" aria-label="Try joining a trip">
                  <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
            <div className="ltt-preview-note"><BadgeCheck size={14} /> Sample tour preview · Ready for 200+ pax groups</div>
          </div>
        </div>
        <div className="ltt-hero-bottomline">
          <span>BUILT FOR REAL GROUP TRAVEL</span>
          <span>Leisure Tours · Corporate MICE · Umrah &amp; Family Groups</span>
        </div>
      </section>

      {/* Value Intro Strip */}
      <section className="ltt-intro-strip">
        <div className="ltt-content-width ltt-intro-inner">
          <div>
            <span className="ltt-kicker">WHY AGENCIES &amp; TRAVELLERS SWITCH</span>
            <h2>Goodbye chaotic WhatsApp groups.<br className="hidden sm:block" /> Hello effortless group travel.</h2>
          </div>
          <p>
            No more buried hotel addresses, endless “where is the bus?” phone calls, or 15-minute paper headcounts. LTT BD keeps your entire verified tour group connected from airport check-in to return flight.
          </p>
        </div>
      </section>

      {/* Core 4 Features */}
      <section id="features" className="ltt-features-section">
        <div className="ltt-content-width">
          <div className="ltt-section-heading">
            <div>
              <span className="ltt-kicker">EVERYTHING IN ONE CALM APP</span>
              <h2>Built for travellers on foot.<br /><span>Engineered for tour leaders.</span></h2>
            </div>
            <p>Intuitive enough for first-time international flyers and parents—powerful enough to run a 200-passenger multi-coach departure.</p>
          </div>
          <div className="ltt-feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article className={`ltt-feature-card ltt-feature-${feature.tone}`} key={feature.title}>
                  <div className="ltt-feature-icon"><Icon size={21} strokeWidth={2.1} /></div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <span className="ltt-feature-line" />
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Dual Audience Value Section: For Tourists vs For Travel Companies */}
      <section className="ltt-dual-section">
        <div className="ltt-content-width">
          <div className="ltt-dual-grid">
            <div className="ltt-dual-card is-tourist">
              <div className="ltt-dual-badge"><Sparkles size={14} /> FOR TRAVELLERS &amp; FAMILIES</div>
              <h3>Total peace of mind in any city</h3>
              <p>Stay connected with your group, find your bus or hotel in one tap, and travel confidently—even when roaming internet slows down.</p>
              <ul className="ltt-dual-list">
                {touristBenefits.map((item) => (
                  <li key={item}><CheckCircle2 size={16} /> <span>{item}</span></li>
                ))}
              </ul>
              <Link href={JOIN_PATH} className="ltt-dual-cta">
                Join your trip <ArrowRight size={15} />
              </Link>
            </div>

            <div className="ltt-dual-card is-agency">
              <div className="ltt-dual-badge is-emerald"><Building2 size={14} /> FOR TRAVEL COMPANIES &amp; LEADERS</div>
              <h3>Five-star operations on every tour</h3>
              <p>Elevate your agency’s professionalism, cut guide stress, and manage rosters, live radar, SOS, and roll calls from one command desk.</p>
              <ul className="ltt-dual-list">
                {agencyBenefits.map((item) => (
                  <li key={item}><CheckCircle2 size={16} /> <span>{item}</span></li>
                ))}
              </ul>
              <Link href="/admin" className="ltt-dual-cta is-dark">
                Operations portal <ArrowUpRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="ltt-how-section">
        <div className="ltt-content-width ltt-how-layout">
          <div className="ltt-how-copy">
            <span className="ltt-kicker ltt-kicker-light">READY IN 3 MINUTES</span>
            <h2>Set up before take-off.<br /><span>Stay in sync all trip long.</span></h2>
            <p>Upload your Excel roster once, share one QR code or invite link on WhatsApp, and watch every passenger join effortlessly.</p>
            <Link href="/admin" className="ltt-text-link">Operations portal <ArrowUpRight size={17} /></Link>
          </div>
          <div className="ltt-step-list">
            {steps.map((step) => (
              <div className="ltt-step" key={step.number}>
                <span className="ltt-step-number">{step.number}</span>
                <div><h3>{step.title}</h3><p>{step.text}</p></div>
                <ArrowUpRight className="ltt-step-arrow" size={18} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closed Roster-Verified Trust Section */}
      <section className="ltt-trust-section">
        <div className="ltt-content-width ltt-trust-card">
          <div className="ltt-trust-icon"><LockKeyhole size={23} /></div>
          <div className="ltt-trust-copy">
            <span className="ltt-kicker">ROSTER-LOCKED GROUP SAFETY</span>
            <h2>Only your verified group.<br /><span>Always in touch together.</span></h2>
            <p>
              Every tour is a closed, private space. Travellers verify using their name plus mobile or passport number already on the agency roster—so outsiders can never enter, while your entire travelling group stays reassured and connected.
            </p>
          </div>
          <div className="ltt-trust-points">
            <div><CheckCircle2 size={17} /> Strict roster verification (no outsiders)</div>
            <div><CheckCircle2 size={17} /> Always-connected group &amp; leader radar</div>
            <div><CheckCircle2 size={17} /> Clean one-click archive after tour ends</div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="ltt-final-cta">
        <div className="ltt-content-width ltt-final-cta-inner">
          <div>
            <span className="ltt-kicker ltt-kicker-light">MAKE YOUR NEXT DEPARTURE UNFORGETTABLE</span>
            <h2>Bring your entire tour group<br />into one live space.</h2>
            <p>Join with your trip invite or sign in to the Operations portal to launch a new departure.</p>
          </div>
          <div className="ltt-final-cta-actions">
            <Link href={JOIN_PATH} className="ltt-button ltt-button-white">
              Join your trip <ArrowRight size={17} />
            </Link>
            <Link href="/admin" className="ltt-button ltt-button-outline">
              Operations portal <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="ltt-cta-decoration"><Navigation size={150} strokeWidth={0.7} /></div>
        </div>
      </section>

      {/* Footer */}
      <footer className="ltt-footer">
        <div className="ltt-content-width ltt-footer-inner">
          <Link href="/" className="ltt-footer-brand" aria-label="LTT BD home">
            <BrandIdentity variant="light" tagline="" compact />
          </Link>
          <p>World-class group travel coordination for tour operators and travellers.</p>
          <div className="ltt-footer-links">
            <Link href={JOIN_PATH}>Join your trip</Link>
            <Link href="/admin">Operations portal</Link>
            <Link href="/#features">Features</Link>
          </div>
          <span className="ltt-footer-copy">© {new Date().getFullYear()} LTT BD</span>
        </div>
      </footer>
    </main>
  );
}
