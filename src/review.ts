import { listToReview, reviewEvent } from "./lib/community.ts";
import { sql } from "./lib/db.ts";
import { listPlaceRequests } from "./lib/place-requests.ts";
import { reviewPending } from "./lib/review-pending.ts";

const [command = "list", id, ...words] = process.argv.slice(2);
const reason = words.join(" ").trim();

if (command === "list") {
  console.log(JSON.stringify(await listToReview(), null, 2));
} else if (command === "auto") {
  if ((await reviewPending()).length > 0) process.exitCode = 1;
} else if (command === "places") {
  console.table([...(await listPlaceRequests())]);
} else if (["approve", "reject"].includes(command) && id && reason) {
  const status = command === "approve" ? "approved" : "rejected";
  const found = await reviewEvent(id, status, reason);
  console.log(found ? `${id}: ${status}` : `${id}: not found`);
  if (!found) process.exitCode = 1;
} else {
  console.error(
    "Usage: review [list | auto | places | approve <id> <reason> | reject <id> <reason>]",
  );
  process.exitCode = 1;
}

await sql.end();
