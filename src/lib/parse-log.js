// Parses a raw Qord Protocol markdown log into a structured node array.
// Handles logs with or without a Title field.

const CATEGORY_MAP = {
  'decisions': 'Decisions',
  'rejected alternatives': 'Rejected',
  'dependencies': 'Dependencies',
  'risk awareness': 'Risks',
  'architecture': 'Architecture',
  'scope boundaries': 'Scope',
  'evolution': 'Evolution',
  'open questions': 'Open',
};

function normalizeCategory(raw) {
  const key = raw.trim().toLowerCase();
  return CATEGORY_MAP[key] || raw.trim();
}

function normalizeSig(raw) {
  const s = raw.trim().toLowerCase();
  if (s === 'high') return 'H';
  if (s === 'medium') return 'M';
  if (s === 'low') return 'L';
  return 'M';
}

function generateTitle(summary) {
  if (!summary) return 'Untitled';
  // Take first ~8 words of the summary as label
  const words = summary.split(/\s+/);
  if (words.length <= 8) return summary.replace(/[.!?]+$/, '');
  return words.slice(0, 7).join(' ') + '...';
}

export function parseQordLog(markdown) {
  if (!markdown || typeof markdown !== 'string') return [];

  // Split on entry headers (## Entry N or ## Entry N: Title)
  const entryBlocks = markdown.split(/^##\s+Entry\s+\d+/im);

  const entries = [];

  for (let i = 0; i < entryBlocks.length; i++) {
    const block = entryBlocks[i].trim();
    if (!block) continue;

    // Extract fields using ** markers
    const extract = (field) => {
      // Match **Field:** or **Field :** followed by content until next ** or end
      const pattern = new RegExp(
        `\\*\\*${field}:\\*\\*\\s*([\\s\\S]*?)(?=\\*\\*[A-Z][a-z]+.*?:\\*\\*|$)`,
        'i'
      );
      const match = block.match(pattern);
      if (!match) return '';
      // Clean up: remove trailing whitespace, dashes, blank lines
      return match[1]
        .replace(/\n---\s*$/g, '')
        .replace(/\s+$/g, '')
        .replace(/^\s+/g, '')
        .trim();
    };

    const category = extract('Category');
    if (!category) continue; // Skip blocks without a category (e.g. header text)

    const entry = {
      category: normalizeCategory(category),
      phase: extract('Phase') || 'Unphased',
      title: extract('Title') || generateTitle(extract('Summary')),
      summary: extract('Summary'),
      reasoning: extract('Reasoning'),
      connections: extract('Connections'),
      significance: normalizeSig(extract('Significance')),
      timestamp: extract('Timestamp'),
    };

    entries.push(entry);
  }

  // Convert to node array with positioning
  const nodes = entries.map((entry, index) => ({
    id: index + 1,
    entry: index + 1,
    cat: entry.category,
    phase: entry.phase,
    x: entries.length > 1 ? (index / (entries.length - 1)) * 0.9 + 0.05 : 0.5,
    title: entry.title,
    summary: entry.summary,
    reasoning: entry.reasoning,
    connections: entry.connections,
    sig: entry.significance,
  }));

  return nodes;
}
