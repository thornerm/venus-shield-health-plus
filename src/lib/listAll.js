// Reads every page of a sorted query so the ordering happens on the server
// and no record is dropped from the list.
export async function listAll(entity, options = {}) {
  const items = [];
  let cursor = null;
  for (;;) {
    const page = await entity.list({ ...options, limit: 200, ...(cursor ? { cursor } : {}) });
    items.push(...(page?.items || []));
    if (!page?.has_more || !page.next_cursor) return items;
    cursor = page.next_cursor;
  }
}