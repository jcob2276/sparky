const DSML_OPEN = /<\s*\|\s*\|\s*DSML\b/i;
const DSML_ANY = /<\s*\/?\s*\|\s*\|\s*DSML[\s\S]*?>/gi;

export function containsDsmlToolMarkup(content: string): boolean {
  return DSML_OPEN.test(content);
}

export function stripDsmlMarkup(content: string): string {
  return content.replace(DSML_ANY, "").replace(/\n{3,}/g, "\n\n").trim();
}
