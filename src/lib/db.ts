import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const globalForDb = globalThis as { sql?: postgres.Sql };

export const sql = globalForDb.sql ?? postgres(url, { onnotice: () => {} });

if (process.env.NODE_ENV !== "production") globalForDb.sql = sql;
