import { jsPDF } from 'jspdf';

const MARGIN = 18;
const WIDTH = 174;

function footer(doc, note) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120);
    doc.text(note, MARGIN, 287);
    doc.text(`${i} / ${pages}`, 210 - MARGIN, 287, { align: 'right' });
  }
}

const DISCLAIMER = 'Venus Shield · compliance documentation, not legal advice · retained six years';

export function exportPolicyPdf(policy) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGIN + 4;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text('VENUS SHIELD · HEALTHCARE COMPLIANCE MODULE', MARGIN, y);
  y += 9;

  doc.setFontSize(17);
  doc.setTextColor(20, 35, 43);
  doc.text(doc.splitTextToSize(`${policy.code} ${policy.title}`, WIDTH), MARGIN, y);
  y += 12;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90);
  const meta = [
    `Version ${policy.current_version}  ·  Status ${policy.status.replace('_', ' ')}  ·  Jurisdiction ${policy.jurisdiction}`,
    `Owner ${policy.owner_name || 'unassigned'}  ·  Approved ${policy.approval_date || 'not approved'}  ·  Retention to 2032-10-27`,
    `Applies to ${policy.applies_to || 'scope not recorded'}`,
  ];
  meta.forEach((line) => {
    doc.text(doc.splitTextToSize(line, WIDTH), MARGIN, y);
    y += 5;
  });

  y += 3;
  doc.setDrawColor(210);
  doc.line(MARGIN, y, 210 - MARGIN, y);
  y += 7;

  doc.setFontSize(10);
  doc.setTextColor(30);
  const body = (policy.body || '').split('\n');
  body.forEach((raw) => {
    if (!raw.trim()) {
      y += 4;
      return;
    }
    const heading = /^\d+\.\s/.test(raw.trim()) && raw.trim().length < 80;
    doc.setFont('helvetica', heading ? 'bold' : 'normal');
    doc.setFontSize(heading ? 11 : 10);
    const lines = doc.splitTextToSize(raw, WIDTH);
    lines.forEach((line) => {
      if (y > 275) {
        doc.addPage();
        y = MARGIN + 6;
      }
      doc.text(line, MARGIN, y);
      y += heading ? 6 : 4.8;
    });
  });

  footer(doc, DISCLAIMER);
  doc.save(`${policy.code.toLowerCase()}-${policy.title.replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').toLowerCase()}-${policy.current_version}.pdf`);
}

export function exportPackPdf(pack, rows) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  let y = 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(90);
  doc.text('VENUS SHIELD · EVIDENCE PACK', 14, y);
  y += 7;

  doc.setFontSize(15);
  doc.setTextColor(20, 35, 43);
  doc.text(`${pack.title} · ${pack.version}`, 14, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(90);
  doc.text(
    `Generated ${new Date().toLocaleDateString('en-US')}  ·  ${rows.length} traceability rows  ·  coverage ${pack.coverage_percent}%  ·  frameworks ${(pack.frameworks || []).join(', ')}`,
    14,
    y
  );
  y += 3;
  doc.setDrawColor(200);
  doc.line(14, y, 283, y);
  y += 6;

  const cols = [
    { label: 'Requirement', x: 14, w: 58 },
    { label: 'Policy', x: 76, w: 62 },
    { label: 'Agents', x: 142, w: 42 },
    { label: 'Evidence', x: 188, w: 62 },
    { label: 'Reviewed', x: 254, w: 20 },
  ];

  const drawHeader = () => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(110);
    cols.forEach((c) => doc.text(c.label.toUpperCase(), c.x, y));
    y += 4;
    doc.setDrawColor(225);
    doc.line(14, y, 283, y);
    y += 4;
  };

  drawHeader();

  rows.forEach((row) => {
    const cells = [
      doc.splitTextToSize(row.requirement, cols[0].w),
      doc.splitTextToSize(row.policy, cols[1].w),
      doc.splitTextToSize(row.agents, cols[2].w),
      doc.splitTextToSize(row.evidence, cols[3].w),
      doc.splitTextToSize(row.last_reviewed || '—', cols[4].w),
    ];
    const height = Math.max(...cells.map((c) => c.length)) * 4 + 3;
    if (y + height > 195) {
      doc.addPage();
      y = 16;
      drawHeader();
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(row.status === 'current' ? 40 : 170);
    cells.forEach((lines, i) => {
      lines.forEach((line, li) => doc.text(line, cols[i].x, y + li * 4));
    });
    y += height;
    doc.setDrawColor(238);
    doc.line(14, y - 1.5, 283, y - 1.5);
  });

  footer(doc, `${DISCLAIMER} · traceability requirement → policy → agent → evidence → last reviewed`);
  doc.save(`${pack.title.replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').toLowerCase()}-${pack.version}.pdf`);
}