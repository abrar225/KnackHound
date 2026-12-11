import type { ReactNode } from "react";
import { absolute } from "@/lib/seo";

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c"),
  }} />;
}

type DirectoryEntry = { id: string; title: string; href: string; description?: string };
type DirectoryGroup = { id: string; name: string; entries: DirectoryEntry[] };

export function CatalogDirectory({ title, description, path, groups, children }: {
  title: string;
  description: string;
  path: string;
  groups: DirectoryGroup[];
  children?: ReactNode;
  primary?: boolean;
}) {
  const all = groups.flatMap((group) => group.entries);
  return (
    <>
      {children ? <aside className="page-wrap catalog-directory">{children}</aside> : null}
      <section id="directory" hidden aria-hidden="true">
        {groups.map((group) => (
          <ul key={group.id} id={group.id}>
            {group.entries.map(({ id, title: entryTitle, href }) => (
              <li key={id} id={id}><a href={href}>{entryTitle}</a></li>
            ))}
          </ul>
        ))}
      </section>
      <JsonLd data={{
        "@type": "CollectionPage", name: title, description, url: absolute(path),
        mainEntity: {
          "@type": "ItemList", numberOfItems: all.length,
          itemListElement: all.map(({ title: itemTitle, href }, i) => ({
            "@type": "ListItem", position: i + 1, name: itemTitle,
            url: href.startsWith("/") ? absolute(href) : href,
          })),
        },
      }} />
    </>
  );
}
