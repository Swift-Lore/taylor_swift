// Shared caption labels and preview/search rules for the event archive.
export const CAPTION_FIELDS = [
  { field: "TAYLOR CAPTION", label: "Taylor’s Caption(s)" },
  { field: "TN CAPTION", label: "Taylor Nation’s Caption(s)" },
];

export function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

export function getEventCaptions(fields = {}) {
  return CAPTION_FIELDS.filter(({ field }) => hasText(fields[field]))
    .map(({ field, label }) => ({ field, label, text: fields[field] }));
}

const searchTerms = query => String(query ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);

// Start excerpts at complete words, keeping the matching term near the front.
function captionExcerpt(text, position, matchLength) {
  let start = Math.max(0, position - 24);
  // If the desired start falls inside a word, advance to its next boundary.
  while (start < position && start > 0 && !/\s/.test(text[start - 1])) start++;
  // A match inside one word (e.g. a hashtag) must include that whole word.
  while (start > 0 && !/\s/.test(text[start - 1])) start--;
  while (start < position && /\s/.test(text[start])) start++;
  let end = Math.min(text.length, Math.max(start + 200, position + matchLength));
  if (end < text.length) {
    while (end > position + matchLength && !/\s/.test(text[end])) end--;
    while (end < text.length && !/\s/.test(text[end])) end++;
  }
  return `${start ? "…" : ""}${text.slice(start, end).trimEnd()}${end < text.length ? "…" : ""}`;
}

export function getEventPreview(fields = {}, query = "") {
  const captions = getEventCaptions(fields);
  const notes = hasText(fields.NOTES) ? fields.NOTES : "";
  const normalPreview = notes ? [{ field: "NOTES", text: notes }] : captions;
  const terms = searchTerms(query);
  // If the title, notes or keywords explain the match, use the normal preview
  // from the beginning. Only jump to a caption when it explains a match that
  // isn't already visible in the other searchable fields.
  const otherText = [fields.EVENT, notes, fields.KEYWORDS, fields.LOCATION, fields.CATEGORY].flat().filter(Boolean).join(" ").toLowerCase();
  const missingTerms = terms.filter(term => !otherText.includes(term));
  if (!missingTerms.length) return normalPreview;
  const matches = captions.map(caption => {
    const lower = caption.text.toLowerCase();
    const positions = missingTerms.map(term => ({ position: lower.indexOf(term), length: term.length })).filter(item => item.position >= 0);
    return { caption, positions };
  }).filter(({ positions }) => positions.length);
  if (!matches.length) return normalPreview;
  matches.sort((a, b) => b.positions.length - a.positions.length);
  const { caption, positions } = matches[0];
  positions.sort((a, b) => a.position - b.position);
  return [{ ...caption, text: captionExcerpt(caption.text, positions[0].position, positions[0].length) }];
}

// Match literal search words, never HTML or raw regular expressions.
export function splitSearchHighlights(text, query = "") {
  const terms = [...new Set(searchTerms(query))].sort((a, b) => b.length - a.length);
  if (!terms.length) return [{ text, match: false }];
  const escaped = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`(${escaped.join("|")})`, "gi");
  return text.split(pattern).filter(Boolean).map(part => ({ text: part, match: terms.includes(part.toLowerCase()) }));
}

export function buildEventSearchFormula(query, includeLocation = false) {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const fields = ["EVENT", "NOTES", ...CAPTION_FIELDS.map(({ field }) => field)];
  if (includeLocation) fields.push("LOCATION", "CATEGORY");
  const clauses = terms.map(term => {
    const literal = JSON.stringify(term);
    const searches = fields.map(field => `SEARCH(${literal}, LOWER({${field}} & ""))`);
    searches.push(`SEARCH(${literal}, LOWER(ARRAYJOIN({KEYWORDS}, ", ")))`);
    return `OR(${searches.join(", ")})`;
  });
  return clauses.length > 1 ? `AND(${clauses.join(", ")})` : clauses[0] || "";
}