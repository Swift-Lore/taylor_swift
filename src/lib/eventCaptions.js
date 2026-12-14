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

export function getEventPreview(fields = {}, query = "") {
  const captions = getEventCaptions(fields);
  const notes = hasText(fields.NOTES) ? fields.NOTES : "";
  // In search results, show a matching caption if the notes do not contain
  // all the search terms. Ordinary timeline cards always prioritize notes.
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (terms.length && !terms.every(term => notes.toLowerCase().includes(term))) {
    const matches = captions.map(caption => {
      const lower = caption.text.toLowerCase();
      const positions = terms.map(term => lower.indexOf(term)).filter(index => index >= 0);
      return { caption, positions };
    }).filter(({ positions }) => positions.length);
    if (matches.length) {
      matches.sort((a, b) => b.positions.length - a.positions.length);
      const { caption, positions } = matches[0];
      const start = Math.max(0, Math.min(...positions) - 24);
      const end = Math.min(caption.text.length, start + 200);
      return [{ ...caption, text: `${start ? "…" : ""}${caption.text.slice(start, end)}${end < caption.text.length ? "…" : ""}` }];
    }
  }
  return notes ? [{ field: "NOTES", text: notes }] : captions;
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