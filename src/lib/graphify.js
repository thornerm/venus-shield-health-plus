const MAX_NODES = 150;
const MAX_LINKS = 300;

// Graphify writes NetworkX node-link JSON: a `nodes` array plus `links` (older builds use `edges`).
export function parseGraphifyGraph(raw) {
  const rawNodes = Array.isArray(raw?.nodes) ? raw.nodes : [];
  const rawLinks = Array.isArray(raw?.links) ? raw.links : Array.isArray(raw?.edges) ? raw.edges : [];

  const nodes = rawNodes
    .slice(0, MAX_NODES)
    .map((node) => ({
      id: String(node?.id ?? node?.label ?? ''),
      label: String(node?.label ?? node?.name ?? node?.id ?? '').slice(0, 80),
      file: String(node?.source_file ?? node?.file ?? '').slice(0, 120),
      type: String(node?.file_type ?? node?.type ?? '').slice(0, 24),
    }))
    .filter((node) => node.id);

  const ids = new Set(nodes.map((node) => node.id));
  const links = rawLinks
    .map((link) => ({ source: String(link?.source ?? ''), target: String(link?.target ?? '') }))
    .filter((link) => ids.has(link.source) && ids.has(link.target))
    .slice(0, MAX_LINKS);

  return {
    nodes,
    links,
    truncated: rawNodes.length > MAX_NODES || rawLinks.length > MAX_LINKS,
  };
}