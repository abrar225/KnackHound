import { JsonLd } from "@/components/CatalogDirectory";
import { directory, directoryPath } from "@/lib/motion";
import { absolute, pageMetadata } from "@/lib/seo";

type Item = (typeof directory.items)[number];

const source = directory.sources[0];
const webItems = directory.items.filter((item) => ["web", "pixel-frames", "website-unverified"].includes(item.web));
const otherItems = directory.items.filter((item) => !webItems.includes(item));
const single = webItems.filter((item) => !("family" in item));
const platformNote = (item: Item) => ("platforms" in item && item.platforms ? ` (${item.platforms.join(", ")})` : "");

const description = `A link-only directory of ${directory.items.length} animations by ${source.name}. Each entry names the effect and links to its page on ${source.name}, where you can preview it and get it under their terms. KnackHound hosts none of their code, prompts, previews or images.`;
export const metadata = pageMetadata(directoryPath, "Animations from other creators | Motion Playbook | KnackHound", description);

function ItemLink({ item }: { item: Item }) {
  return (
    <li id={item.id}>
      <a href={item.url} rel="noopener">{item.title}</a>{platformNote(item)}
    </li>
  );
}

export default function MotionDirectoryPage() {
  return (
    <article className="page-wrap catalog-directory motion-directory">
      <nav aria-label="Breadcrumb"><a href="/playbook#directory">Motion Playbook</a></nav>
      <header>
        <h1>Animations from other creators</h1>
        <p>{description}</p>
      </header>
      <section aria-labelledby="credit">
        <h2 id="credit">Credit</h2>
        <p>
          These effects are made by <a href={source.url} rel="noopener">{source.name}</a>. {source.credit}
        </p>
        <p>
          Their <a href={source.termsUrl} rel="noopener">terms of use</a> apply to anything you take from them.
          The list was read from <a href={source.listingUrl} rel="noopener">their free category</a> on {source.capturedOn}
          {" "}and may differ from what the site shows today. These entries are not Motion Playbook demos and have no
          KnackHound prompt.
        </p>
      </section>
      {directory.families.map((family) => (
        <section key={family.id} id={family.id} aria-labelledby={`${family.id}-title`}>
          <h2 id={`${family.id}-title`}>{family.title}</h2>
          <p>{family.itemCount} on {source.name}.</p>
          <ul>
            {webItems.filter((item) => "family" in item && item.family === family.id).map((item) => <ItemLink key={item.id} item={item} />)}
          </ul>
        </section>
      ))}
      <section id="metalforge-individual" aria-labelledby="metalforge-individual-title">
        <h2 id="metalforge-individual-title">Individual designs</h2>
        <ul>{single.map((item) => <ItemLink key={item.id} item={item} />)}</ul>
      </section>
      {otherItems.length > 0 && (
        <section id="metalforge-not-web" aria-labelledby="metalforge-not-web-title">
          <h2 id="metalforge-not-web-title">Not for the web</h2>
          <p>These are for SwiftUI or React Native, or produce an image. They are listed for completeness.</p>
          <ul>{otherItems.map((item) => <ItemLink key={item.id} item={item} />)}</ul>
        </section>
      )}
      <JsonLd data={{
        "@type": "CollectionPage", name: "Animations from other creators", description, url: absolute(directoryPath),
        isPartOf: { "@type": "CollectionPage", name: "Motion Playbook", url: absolute("/playbook") },
        mainEntity: {
          "@type": "ItemList", numberOfItems: directory.items.length,
          itemListElement: directory.items.map((item, i) => ({ "@type": "ListItem", position: i + 1, name: item.title, url: item.url })),
        },
      }} />
    </article>
  );
}
