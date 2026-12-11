import catalog from "../../catalog/motion-playbook.json";

export const { groups: motionGroups, entries: motionEntries } = catalog;
const byId = new Map(motionEntries.map((entry) => [entry.id, entry]));
export const motionEntry = (id: string) => byId.get(id);
export const motionPath = (id: string) => `/playbook/${id}`;

// Link-only listings of animations made by other creators. Never part of the Playbook's demos or counts.
export { default as directory } from "../../catalog/motion-directory.json";
export const directoryPath = "/playbook/directory";
