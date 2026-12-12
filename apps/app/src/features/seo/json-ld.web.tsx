/**
 * schema.org data as JSON-LD, in the page itself so that it is part of the server's first response.
 * What a sitter wrote ends up inside, so `<` is escaped: a `</script>` in a description must not be
 * able to close the tag.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  // biome-ignore lint/security/noDangerouslySetInnerHtml: the JSON is escaped just above.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
