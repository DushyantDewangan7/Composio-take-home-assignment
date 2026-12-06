import { getStore } from "./store";

/** Guides the live agent finished recently, for the side panel. Newest first, one per app. */
export interface RecentGuide {
  id: string;
  name: string;
  toolkitSlug: string | null;
  builtOn: string;
}

const KEY = "recent:guides";
const MAX = 8;

export async function addRecent(g: RecentGuide): Promise<void> {
  const store = getStore();
  const list = (await store.get<RecentGuide[]>(KEY)) ?? [];
  const next = [g, ...list.filter((x) => x.name.toLowerCase() !== g.name.toLowerCase())].slice(0, MAX);
  await store.set(KEY, next, 30 * 24 * 3600);
}

export async function getRecent(): Promise<RecentGuide[]> {
  try {
    return (await getStore().get<RecentGuide[]>(KEY)) ?? [];
  } catch {
    return [];
  }
}
