import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, FileCheck2, Link2, ShieldCheck } from 'lucide-react';

const CTA = 'Start your readiness sprint';

const PROBLEMS = [
  {
    title: 'The review arrives with a deadline',
    body: 'A hospital questionnaire, a security review and an AI governance committee, all due before the pilot can begin.',
  },
  {
    title: 'The evidence lives in eight places',
    body: 'Policies in a shared drive, attestations in an inbox, config screenshots on someone’s desktop.',
  },
  {
    title: 'One missing document stalls the deal',
    body: 'A requirement with no document behind it sends the pack back, and the review deadline keeps moving closer.',
  },
];

const BENEFITS = [
  {
    icon: Link2,
    title: 'Evidence coverage',
    body: 'See which hospital requirement has no document behind it, before the committee finds it for you.',
  },
  {
    icon: FileCheck2,
    title: 'Versioned evidence packs',
    body: 'Every requirement traced to a document, with its review date and expiry attached.',
  },
  {
    icon: ShieldCheck,
    title: 'A trust page with a view log',
    body: 'A time-limited link the committee can open, and a record of when each view happened.',
  },
  {
    icon: ClipboardList,
    title: 'Expiry watch',
    body: 'Policies, attestations and vendor BAAs surface before they lapse in the middle of a deal.',
  },
];

const STEPS = [
  { title: 'Register your agents', body: 'Model, tools, data sources and named owner in one register a reviewer can read.' },
  { title: 'Map requirements to evidence', body: 'Coverage against the requirements the hospital cites, with gaps flagged first.' },
  { title: 'Ship the pack and the trust page', body: 'A versioned pack for the committee, and a link that logs every view.' },
];

export default function LandingBody() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-5 py-14 sm:py-16">
        <h2 className="max-w-2xl font-display text-[24px] leading-tight tracking-[-0.01em] text-foreground sm:text-[28px]">
          Hospital review is an evidence problem, not a questionnaire problem.
        </h2>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {PROBLEMS.map((item) => (
            <div key={item.title} className="rounded-lg border border-border bg-card p-4">
              <p className="text-[13px] font-medium leading-snug text-foreground">{item.title}</p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:py-16">
          <h2 className="font-display text-[24px] leading-tight tracking-[-0.01em] text-foreground sm:text-[28px]">
            What the workspace does
          </h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {BENEFITS.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-secondary text-primary">
                  <Icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-[13px] font-medium leading-snug text-foreground">{title}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:py-16">
        <h2 className="font-display text-[24px] leading-tight tracking-[-0.01em] text-foreground sm:text-[28px]">
          Three steps to a pack a committee can open
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-lg border border-border border-t-2 border-t-gold bg-card p-4">
              <p className="font-mono text-[11px] text-muted-foreground">0{index + 1}</p>
              <p className="mt-1.5 text-[13px] font-medium leading-snug text-foreground">{step.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-sidebar">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-5 py-12 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-[24px] leading-tight tracking-[-0.01em] text-white sm:text-[28px]">
              Start the sprint with the gaps, not the scramble.
            </h2>
            <p className="mt-1.5 text-[12.5px] text-white/60">
              Tell us the review you are facing and we reply within one business day.
            </p>
          </div>
          <Link
            to="/contact"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[3px] bg-gold px-5 py-2.5 text-[13px] font-semibold text-gold-foreground hover:bg-gold/90"
          >
            {CTA} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </>
  );
}