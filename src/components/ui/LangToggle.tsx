'use client';

import { useGuestLang } from '@/lib/ux-helpers';

/** EN / বাংলা segmented switch. Shares persisted language state with the guest app. */
export default function LangToggle({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const [lang, setLang] = useGuestLang();
  return (
    <div className={`ltt-lang-toggle ${tone === 'dark' ? 'is-dark' : ''}`} role="group" aria-label="Language">
      <button type="button" aria-pressed={lang === 'en'} className={lang === 'en' ? 'is-on' : ''} onClick={() => setLang('en')}>
        EN
      </button>
      <button type="button" aria-pressed={lang === 'bn'} className={lang === 'bn' ? 'is-on' : ''} onClick={() => setLang('bn')} lang="bn">
        বাংলা
      </button>
    </div>
  );
}
