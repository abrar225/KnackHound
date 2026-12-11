import { CatalogDirectory } from "@/components/CatalogDirectory";
import { PlaybookFrame } from "@/components/PlaybookFrame";
import { directory, directoryPath, motionEntries, motionGroups, motionPath } from "@/lib/motion";
import { pageMetadata } from "@/lib/seo";

const description = `Motion Playbook is a library of ${motionEntries.length} web animation and interface examples. Browse by technique, try live demos, and reuse implementation prompts with recorded source credit.`;
export const metadata = pageMetadata("/playbook", "Motion Playbook | Animation examples and prompts | KnackHound", description);

export default function MotionPlaybookPage() {
  return (
    <>
      <PlaybookFrame />
      <CatalogDirectory title="Motion Playbook" description={description} path="/playbook" primary groups={motionGroups.map((group) => ({
        ...group,
        entries: motionEntries.filter((entry) => entry.group === group.id).map((entry) => ({
          id: `directory-${entry.id}`, title: entry.title, href: motionPath(entry.id), description: entry.summary,
        })),
      }))}>
        <p>
          More animations by other creators are listed in the <a href={directoryPath}>link-only directory</a>:
          {" "}{directory.items.length} effects from {directory.sources[0].name}, each linking to its page there.
        </p>
      </CatalogDirectory>
    </>
  );
}
