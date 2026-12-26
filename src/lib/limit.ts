import { createHash } from "node:crypto";
import { sql } from "./db.ts";

export async function clearUses() {
  await sql`DELETE FROM uses WHERE expires_at <= now()`;
}

export function createLimiter(name: string, max: number, windowMs: number) {
  return async (key: string, record = true) => {
    const id = createHash("sha256").update(`${name} ${key}`).digest("hex");
    return sql.begin(async (tx) => {
      await tx`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))`;
      await tx`DELETE FROM uses WHERE expires_at <= now()`;
      const [{ count }] = await tx<{ count: number }[]>`
        SELECT count(*)::int FROM uses WHERE id = ${id}
      `;
      if (count >= max) return false;
      if (record) {
        await tx`
          INSERT INTO uses (id, expires_at)
          VALUES (${id}, now() + ${windowMs} * interval '1 millisecond')
        `;
      }
      return true;
    });
  };
}
