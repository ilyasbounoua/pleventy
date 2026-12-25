import { listUnjudged, saveVerdict } from "./community.ts";
import { judge } from "./reviewer.ts";
import { fetchPage } from "./safe-fetch.ts";

export async function reviewPending(onlyId?: string) {
  const failed: string[] = [];
  for (const { id, url, ...event } of await listUnjudged()) {
    if (onlyId && id !== onlyId) continue;
    try {
      const verdict = await judge(event, await fetchPage(url));
      await saveVerdict(id, verdict);
      console.log(id, JSON.stringify(verdict));
    } catch (error) {
      console.error(`Review of ${id} failed:`, error);
      failed.push(id);
    }
  }
  return failed;
}
