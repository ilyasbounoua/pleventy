import { handleSchedule } from "@vercel/schedules";
import { importEvents } from "@/lib/import-events";
import { clearUses } from "@/lib/limit";
import { reviewPending } from "@/lib/review-pending";

export const maxDuration = 300;

export const POST = handleSchedule(async () => {
  await clearUses();
  const unreviewed = await reviewPending();
  const failed = [...(await importEvents(true)), ...unreviewed];
  if (failed.length > 0) throw new Error(`Failed: ${failed.join(", ")}`);
});
