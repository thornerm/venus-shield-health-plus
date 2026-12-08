import { Link } from 'react-router-dom';
import PublicShell from '@/components/PublicShell';
import { Button } from '@/components/ui/button';

export default function About() {
  return (
    <PublicShell>
      <h1 className="font-display text-[34px] leading-tight text-foreground">About Venus Shield Healthcare Module</h1>
      <div className="mt-6 space-y-4 text-[14px] leading-relaxed text-muted-foreground">
        <p>
          The Venus Shield Healthcare Module is a compliance operations workspace that helps health-tech vendors clear
          hospital AI governance reviews faster and at lower cost. Hospitals now ask vendors detailed questions about how
          their AI agents handle data, who oversees them, how models change over time, and what happens when something
          goes wrong. Answering those questions usually means weeks of scrambling for documents and policies.
        </p>
        <p>
          The Module brings that work into one place. It keeps a register of your AI agents, a library of healthcare
          policy templates, and a reusable answer library for security questionnaires. It builds versioned evidence packs
          that trace every requirement to a document, tracks vendor and BAA status, and watches for expiring policies so
          nothing lapses during a deal. Every suggestion is reviewed by a person before it is sent to a hospital.
        </p>
        <p>
          It is built for small and mid-sized health-tech companies that sell AI-enabled products to hospitals and health
          systems, and for the consultants who support them. The Module is metadata-first: it does not process patient
          data, and it never sits in your production request path. Records are retained for six years in immutable
          storage, and all components run under a single HIPAA business associate agreement.
        </p>
        <p>
          The Module is built by Venus AI Pros, the team behind the Venus Shield family of AI governance tools. Our goal is
          simple: turn hospital procurement from a roadblock into a repeatable, evidence-backed process, so good products
          reach clinicians sooner.
        </p>
      </div>
      <Button asChild size="sm" className="mt-8 rounded-[3px] text-[12.5px] font-medium">
        <Link to="/contact">Book an evidence review</Link>
      </Button>
    </PublicShell>
  );
}