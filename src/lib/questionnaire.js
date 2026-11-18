export function recount(items) {
  return {
    question_count: items.length,
    parsed_count: items.length,
    answered_count: items.filter((i) => i.status === 'answered').length,
    needs_evidence_count: items.filter((i) => i.status === 'needs_evidence').length,
    needs_input_count: items.filter((i) => i.status === 'needs_input').length,
    unmatched_count: items.filter((i) => i.status === 'unmatched').length,
  };
}

export function exportRows(items) {
  return items
    .slice()
    .sort((a, b) => Number(a.number) - Number(b.number))
    .map((i) => ({
      Number: i.number,
      Section: i.section,
      Question: i.question_text,
      Response: i.answer_text || '',
      Status: i.status,
      Category: i.category,
      Evidence: (i.evidence_refs || []).join(' '),
      Reviewer: i.reviewer || '',
    }));
}

export function statusTone(status) {
  return { answered: 'ok', needs_evidence: 'warning', needs_input: 'info', unmatched: 'neutral' }[status] || 'neutral';
}