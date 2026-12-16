import type { EventItem } from "@/lib/data";

/** Every R2 file an event uses: pictures named in its details, plus anything in its own poster folder. */
export function eventKeys(e: EventItem): Set<string> {
  const out = new Set<string>();
  const text = JSON.stringify(e);
  for (const m of text.matchAll(/\/(img\/[^"\s?]+|(?:photos|people|artists)\/[^"\s?]+|events\/[a-z0-9-]+\/[a-z0-9-]+\.(?:jpg|png|webp))/g)) {
    const p = m[1];
    if (p.startsWith("img/")) out.add(p.slice(4));
    else if (p.startsWith("events/")) out.add(`site/${p}`);
    else {
      out.add(`site/${p}`);
      const [dir, ...rest] = p.split("/");
      out.add(`site/${dir}/sm/${rest.join("/")}`);
    }
  }
  return out;
}

/**
 * Files that belong to this event alone, safe to delete with it: its uploads (events/…) and its own
 * poster folder (site/events/<folder>/), unless another event uses them. Shared site pictures
 * (site/photos, site/people, site/artists) are left, because the rest of the website uses them.
 */
export function ownFiles(e: EventItem, others: EventItem[]) {
  const used = new Set<string>();
  others.forEach((o) => eventKeys(o).forEach((k) => used.add(k)));
  const usedFolders = new Set([...used].filter((k) => k.startsWith("site/events/")).map((k) => k.split("/").slice(0, 3).join("/") + "/"));
  const keys = new Set<string>(), folders = new Set<string>();
  eventKeys(e).forEach((k) => {
    if (k.startsWith("events/") && !used.has(k)) keys.add(k);
    if (k.startsWith("site/events/")) {
      const f = k.split("/").slice(0, 3).join("/") + "/";
      if (!usedFolders.has(f)) folders.add(f);
    }
  });
  return { keys: [...keys], folders: [...folders] };
}
