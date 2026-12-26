import { sql } from "./lib/db.ts";
import { translateEvents } from "./lib/translate.ts";

const [max = "1000"] = process.argv.slice(2);

await translateEvents(Number(max), Number.POSITIVE_INFINITY);
await sql.end();
