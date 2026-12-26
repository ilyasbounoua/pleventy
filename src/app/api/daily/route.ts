import { handleSchedule } from "@vercel/schedules";
import { importEvents } from "@/lib/import-events";
import { reviewPending } from "@/lib/review-pending";
import { translateEvents } from "@/lib/translate";

const WORK_MS = 240_000;
const MAX_TRANSLATIONS = 1500;

export const maxDuration = 300;

export const POST = handleSchedule(async () => {
  const deadline = Date.now() + WORK_MS;
  const unreviewed = await reviewPending();
  const failed = [...(await importEvents(true)), ...unreviewed];
  await translateEvents(MAX_TRANSLATIONS, deadline);
  if (failed.length > 0) throw new Error(`Failed: ${failed.join(", ")}`);
});
