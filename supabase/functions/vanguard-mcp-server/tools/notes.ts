/** Words of the query; PostgREST `or` filters treat these characters as syntax. */
export function searchWords(query: string) {
  return query.replace(/[,()*%\\:."]/g, " ").split(/\s+/).filter(Boolean)
    .slice(0, 8);
}

const NOTE_PREVIEW = 2000;

/** Plain text of a note body: notes are stored as editor HTML with signed image URLs. */
export function noteText(html: string | null) {
  const text = (html ?? "")
    .replace(/<img\b[^>]*>/gi, " [image] ")
    .replace(/<(br|\/p|\/h\d|\/li|\/div|\/tr|\/blockquote)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/[ \t]+/g, " ").replace(/ *\n[\s]*/g, "\n").trim();
  return text.length > NOTE_PREVIEW
    ? { content: `${text.slice(0, NOTE_PREVIEW)}…`, content_truncated: true }
    : { content: text, content_truncated: false };
}
