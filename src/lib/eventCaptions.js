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

// Use the same ignored characters in JavaScript and Airtable (RE2).
// Ignore whitespace and hashtag markers, but retain other punctuation.
const IGNORED = /[ \t\n\r\f#\u00a0]/gu;
const AIRTABLE_IGNORED = "[\\s#\u00a0]+";
export function normalizeEventSearch(value) {
  return String(value ?? "").toLowerCase().replace(IGNORED, "");
}

// Retain original UTF-16 offsets so highlights and excerpts use the original
// text, including spaces, emoji, capitalization, and hashtag markers.
function searchIndex(value) {
  const text = String(value ?? "");
  const starts = [], ends = [];
  let normalized = "", offset = 0;
  for (const character of text) {
    const folded = normalizeEventSearch(character);
    for (let i = 0; i < folded.length; i++) {
      starts.push(offset);
      ends.push(offset + character.length);
    }
    normalized += folded;
    offset += character.length;
  }
  return { text, normalized, starts, ends };
}

export function findEventSearchMatches(value, query = "") {
  const needle = normalizeEventSearch(query);
  if (!needle) return [];
  const { text, normalized, starts, ends } = searchIndex(value);
  const matches = [];
  let cursor = 0;
  while (cursor < normalized.length) {
    const position = normalized.indexOf(needle, cursor);
    if (position < 0) break;
    let start = starts[position];
    const end = ends[position + needle.length - 1];
    // Highlight an immediately preceding hashtag marker as part of the match.
    if (start > 0 && text[start - 1] === "#") start--;
    const last = matches[matches.length - 1];
    if (last && start < last.end) last.end = Math.max(last.end, end);
    else matches.push({ start, end });
    cursor = position + needle.length;
  }
  return matches;
}

// Start excerpts at complete words, keeping the matching phrase near the front.
function captionExcerpt(text, position, matchLength) {
  let start = Math.max(0, position - 24);
  while (start < position && start > 0 && !/\s/.test(text[start - 1])) start++;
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
  const needle = normalizeEventSearch(query);
  if (!needle) return normalPreview;
  // Keep previews at the beginning when the title or tags explain the match.
  // Match each field independently, just like Airtable's OR formula.
  const otherFields = [fields.EVENT, fields.KEYWORDS?.join?.(", ") ?? fields.KEYWORDS, fields.LOCATION, fields.CATEGORY];
  if (otherFields.some(value => normalizeEventSearch(value).includes(needle))) return normalPreview;
  if (notes && normalizeEventSearch(notes).includes(needle)) return normalPreview;
  // Only jump to a caption when the match isn't explained by another field.
  for (const caption of captions) {
    const match = findEventSearchMatches(caption.text, query)[0];
    if (match) return [{ ...caption, text: captionExcerpt(caption.text, match.start, match.end - match.start) }];
  }
  return normalPreview;
}

// Return safe text fragments rather than injecting HTML or user-supplied regex.
export function splitSearchHighlights(value, query = "") {
  const text = String(value ?? "");
  const matches = findEventSearchMatches(text, query);
  if (!matches.length) return [{ text, match: false }];
  const parts = [];
  let cursor = 0;
  for (const { start, end } of matches) {
    if (start > cursor) parts.push({ text: text.slice(cursor, start), match: false });
    parts.push({ text: text.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), match: false });
  return parts;
}

export function buildEventSearchFormula(query, includeLocation = false) {
  const needle = normalizeEventSearch(query);
  // A punctuation-only hashtag/whitespace query must not match the whole table.
  if (!needle) return "FALSE()";
  const fields = ["EVENT", "NOTES", ...CAPTION_FIELDS.map(({ field }) => field)];
  if (includeLocation) fields.push("LOCATION", "CATEGORY");
  const values = [...fields.map(field => `{${field}} & ""`), 'ARRAYJOIN({KEYWORDS}, ", ")'];
  const literal = JSON.stringify(needle);
  const regex = JSON.stringify(AIRTABLE_IGNORED);
  const searches = values.map(value => `SEARCH(${literal}, REGEX_REPLACE(LOWER(${value}), ${regex}, "")) > 0`);
  return `OR(${searches.join(", ")})`;
}