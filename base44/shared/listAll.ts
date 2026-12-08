// Pages through every record of a query with the cursor, so a background scan
// never silently stops at the first page.
export async function listAll(entity, options = {}) {
  const items = [];
  let cursor = null;
  for (;;) {
    const page = await entity.list({ ...options, limit: 500, ...(cursor ? { cursor } : {}) });
    items.push(...(page?.items || []));
    if (!page?.has_more || !page.next_cursor) return items;
    cursor = page.next_cursor;
  }
}