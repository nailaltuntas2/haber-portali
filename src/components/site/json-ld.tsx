export function JsonLd({ data }: { data: object }) {
  // < karakteri kaçırılır: script içine HTML enjeksiyonunu önler
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
