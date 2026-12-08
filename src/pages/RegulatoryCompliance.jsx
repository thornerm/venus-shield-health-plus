import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import RequirementComplianceTable from '@/components/regulatory/RequirementComplianceTable';
import { loadRegulatoryCompliance } from '@/lib/regulatoryCompliance';

const linkBtn =
  'inline-flex items-center gap-2 rounded-[3px] border border-border bg-card px-3.5 py-2 text-[12.5px] font-medium text-foreground transition-colors hover:bg-muted';

export default function RegulatoryCompliance() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadRegulatoryCompliance()
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  const summary = data?.summary;

  return (
    <div>
      <PageHeader
        eyebrow="Regulatory compliance"
        title="Requirement compliance"
        description="Where each regulatory requirement stands, measured from the policies, evidence items, blocked governed actions and remediation tasks held in this workspace. Counts reflect the records you can access."
        actions={
          <>
            <Link to="/regulatory" className={linkBtn}>Regulatory tracker</Link>
            <Link to="/evidence" className={linkBtn}>Evidence packs</Link>
          </>
        }
      />

      {failed && (
        <p className="rounded-lg border border-border bg-card px-4 py-3 text-[12px] text-destructive">
          The compliance view could not be loaded. Try again in a moment.
        </p>
      )}

      {!failed && !data && <p className="py-20 text-center text-[12px] text-muted-foreground">Measuring requirement compliance…</p>}

      {data && (
        <>
          <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Requirements compliant"
              value={summary.compliant}
              suffix={`of ${summary.requirements}`}
              tone={summary.nonCompliantRows ? 'danger' : summary.compliant ? 'ok' : 'neutral'}
              hint={`${summary.partial} partial · ${summary.nonCompliantRows} non-compliant · ${summary.notAssessed} not assessed`}
            />
            <StatCard
              label="Violations recorded"
              value={summary.violations}
              tone={summary.violations ? 'danger' : 'ok'}
              hint={summary.unmappedViolations ? `${summary.unmappedViolations} blocked action(s) match no catalogued requirement` : 'Blocked governed actions tied to a requirement'}
            />
            <StatCard
              label="Non-compliant items"
              value={summary.nonCompliantItems}
              tone={summary.nonCompliantItems ? 'danger' : 'ok'}
              hint="Expired, missing, rejected or out-of-date evidence"
            />
            <StatCard
              label="Corrective actions taken"
              value={summary.actionsDone}
              tone={summary.actionsDone ? 'ok' : 'neutral'}
              hint={`${summary.actionsOpen} still open`}
            />
          </div>

          {summary.notAssessed === summary.requirements && (
            <div className="mb-5 rounded-lg border border-dashed border-border bg-card/60 px-4 py-3">
              <p className="text-[12px] font-medium text-foreground">No requirement has linked records yet</p>
              <p className="mt-1 max-w-3xl text-[11.5px] leading-relaxed text-muted-foreground">
                Statuses fill in once policies carry the requirement's policy codes, evidence items reference the requirement or its policies,
                and remediation tasks are opened against them. Register an agent, add the policy library and load evidence to start measuring.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/policies" className="rounded-[3px] bg-primary px-3 py-1.5 text-[12px] font-medium text-primary-foreground transition-opacity hover:opacity-90">
                  Policy library
                </Link>
                <Link to="/evidence" className={linkBtn}>Add evidence</Link>
                <Link to="/register" className={linkBtn}>Agent register</Link>
              </div>
            </div>
          )}

          <RequirementComplianceTable rows={data.rows} />

          <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">
            A requirement is compliant when verified evidence is on file with no open violation and every linked policy binding is in place.
            Anything with a violation or a non-compliant item is non-compliant. This is a readiness measure from stored records, not a legal
            determination of compliance.
          </p>
        </>
      )}
    </div>
  );
}