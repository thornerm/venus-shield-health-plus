import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';

const CTA = 'Start your readiness sprint';

const STATS = [
  { value: '0', label: 'PHI processed', note: 'Metadata and documents only' },
  { value: '6 yrs', label: 'Immutable retention', note: 'Every record, every version' },
  { value: '1 BAA', label: 'Covers every component', note: 'One agreement, no gaps' },
];

const RECEIVES = [
  'Each hospital requirement mapped to the document that answers it',
  'A versioned pack with review and expiry dates attached',
  'A time-limited trust page that records every view',
];

const FRAMEWORKS = [
  'HIPAA §164.308(a)(1)',
  'HIPAA §164.502(e)',
  'HIPAA §164.504(e)',
  'NIST AI RMF',
  'HITRUST-aligned',
];

export default function LandingHero() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-12 pt-9 sm:pb-16 sm:pt-12">
      <div className="grid items-start gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold">
            For health-tech vendors selling AI into hospitals
          </p>
          <h1 className="mt-4 font-display text-[34px] leading-[1.08] tracking-[-0.02em] text-white sm:text-[46px]">
            Clear the hospital AI review with evidence a committee can open.
          </h1>
          <p className="mt-4 max-w-[54ch] text-[14px] leading-relaxed text-white/70 sm:text-[15px]">
            Turn the questionnaire, the security review and the AI governance committee into one checked evidence pack, a
            versioned record, and a trust page that shows you when it was read.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <Link
              to="/contact"
              className="inline-flex items-center gap-1.5 rounded-[3px] bg-gold px-5 py-2.5 text-[13px] font-semibold text-gold-foreground hover:bg-gold/90"
            >
              {CTA} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center rounded-[3px] border border-white/40 bg-white/10 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-white/20"
            >
              Create account
            </Link>
          </div>
          <p className="mt-2.5 text-[11.5px] text-white/55">
            30-minute review · no PHI needed to start · create an account any time
          </p>

          <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4 border-t border-white/10 pt-5">
            {STATS.map((stat) => (
              <div key={stat.label}>
                <dt className="font-mono text-[20px] leading-none text-white">{stat.value}</dt>
                <dd className="mt-1.5 text-[11px] leading-snug text-white/70">
                  {stat.label}
                  <span className="mt-0.5 block text-[10px] text-white/40">{stat.note}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-lg border border-white/10 bg-white/[0.05] p-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
            What the committee receives
          </p>
          <ul className="mt-3 space-y-2.5">
            {RECEIVES.map((line) => (
              <li key={line} className="flex gap-2 text-[12.5px] leading-snug text-white/80">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" />
                {line}
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/45">
              Built against the frameworks committees cite
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {FRAMEWORKS.map((framework) => (
                <span
                  key={framework}
                  className="rounded-[3px] bg-white/[0.07] px-2 py-1 text-[10.5px] text-white/70 ring-1 ring-white/10"
                >
                  {framework}
                </span>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-white/45">
            Built by Venus AI Pros, the team behind the Venus Shield AI governance tools.
          </p>
        </div>
      </div>
    </section>
  );
}