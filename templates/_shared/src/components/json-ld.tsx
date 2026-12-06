export default function JsonLd({ schema }: { schema: unknown }) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON.stringify output, the documented way to emit JSON-LD in Next
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}
