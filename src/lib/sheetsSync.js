import { base44 } from '@/api/base44Client';

// Pushes one record to the signed-in user's connected spreadsheet.
// Silent no-op when the user hasn't connected Sheets or set a spreadsheet yet.
export async function pushToSheet(kind, id) {
  try {
    const me = await base44.auth.me();
    if (!me?.sheets_spreadsheet_id) return;
    await base44.functions.invoke('syncToSheet', { action: 'push', spreadsheetId: me.sheets_spreadsheet_id, kind, id });
  } catch (_e) {
    // Sync is best-effort; it must never block a status change.
  }
}

export const extractSpreadsheetId = (value) => {
  const m = String(value || '').match(/\/d\/([\w-]+)/);
  return m ? m[1] : String(value || '').trim();
};