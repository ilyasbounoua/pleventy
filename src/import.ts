import { sql } from "./lib/db.ts";
import { importEvents } from "./lib/import-events.ts";

const failed = await importEvents();
if (failed.length > 0) process.exitCode = 1;

await sql.end();
