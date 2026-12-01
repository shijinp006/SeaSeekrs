// Copies every row of the old MySQL / TiDB database into the PostgreSQL one, once, after the move to PostgreSQL.
//
//   1. DATABASE_URL      = the PostgreSQL database, with its tables made:  npx prisma migrate deploy
//   2. MYSQL_SOURCE_URL  = the old database (it is only read, never changed)
//   3. node scripts/copy-mysql-to-postgres.mjs
//
// All in one transaction: if anything fails, nothing is written. It stops at once if PostgreSQL already holds rows,
// so it never overwrites. Afterwards it counts the rows on both sides, table by table, and says whether they match.

import mariadb from "mariadb";
import pg from "pg";

process.loadEnvFile?.(".env");

const SOURCE = process.env.MYSQL_SOURCE_URL;
const TARGET = process.env.DATABASE_URL;
if (!SOURCE || !TARGET?.startsWith("postgres")) {
  console.error("Set MYSQL_SOURCE_URL (the old MySQL / TiDB database) and DATABASE_URL (the PostgreSQL one) in .env first.");
  process.exit(1);
}

// in this order: a session needs its user
const TABLES = ["User", "Session", "LoginAttempt", "Entry", "Media", "Post", "Publish", "Booking", "Boat", "Amenity"];
// tables whose id counts up: PostgreSQL has to go on from the highest one copied
const SERIAL = ["LoginAttempt", "Publish"];

const src = new URL(SOURCE);
const hosted = (u) => /[a-z]\.[a-z]/i.test(u.hostname);
const mysql = await mariadb.createConnection({
  host: src.hostname,
  port: Number(src.port || 3306),
  user: decodeURIComponent(src.username),
  password: decodeURIComponent(src.password),
  database: src.pathname.slice(1),
  // dates as written (UTC, as Prisma keeps them): never moved by the time zone of this computer
  dateStrings: true,
  bigIntAsNumber: false,
  connectTimeout: 30_000, // a hosted database may first have to wake up
  ...(src.searchParams.get("sslaccept") === "strict" || hosted(src) ? { ssl: { minVersion: "TLSv1.2", rejectUnauthorized: true } } : { allowPublicKeyRetrieval: true }),
});

const dst = new URL(TARGET);
const pgc = new pg.Client({ connectionString: TARGET, ...(!dst.searchParams.has("sslmode") && { ssl: hosted(dst) ? { rejectUnauthorized: true } : false }) });
await pgc.connect();

const q = (name) => `"${name}"`;

/** The columns of a PostgreSQL table, with their types */
async function columnsOf(table) {
  const { rows } = await pgc.query(
    "SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position",
    [table],
  );
  if (!rows.length) throw new Error(`PostgreSQL has no table ${table}: run  npx prisma migrate deploy  first`);
  return rows.map((r) => ({ name: r.column_name, type: r.data_type }));
}

/** A MySQL value as PostgreSQL takes it */
function convert(value, type) {
  if (value === null || value === undefined) return null;
  if (type === "boolean") return value === true || value === 1 || value === "1" || (typeof value === "bigint" && value === 1n);
  if (type === "jsonb" || type === "json") return typeof value === "string" ? value : JSON.stringify(value);
  if (type === "bigint" || type === "integer") return String(value);
  return value; // text, enums, dates as "2026-12-01 10:00:00.123" (UTC) and "2026-12-01"
}

const counts = [];
try {
  // 1. PostgreSQL must be empty: never overwrite
  for (const t of TABLES) {
    const { rows } = await pgc.query(`SELECT count(*)::int AS n FROM ${q(t)}`);
    if (rows[0].n > 0) throw new Error(`PostgreSQL already has ${rows[0].n} rows in ${t}. Nothing was copied.`);
  }

  // 2. copy, all in one transaction
  await pgc.query("BEGIN");
  for (const t of TABLES) {
    const cols = await columnsOf(t);
    const exists = (await mysql.query("SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ?", [t]))[0].n > 0;
    const rows = exists ? await mysql.query(`SELECT ${cols.map((c) => `\`${c.name}\``).join(", ")} FROM \`${t}\``) : [];
    for (let i = 0; i < rows.length; i += 200) {
      const batch = rows.slice(i, i + 200);
      const values = [];
      const tuples = batch.map((row) => `(${cols.map((c) => `$${values.push(convert(row[c.name], c.type))}`).join(", ")})`);
      await pgc.query(`INSERT INTO ${q(t)} (${cols.map((c) => q(c.name)).join(", ")}) VALUES ${tuples.join(", ")}`, values);
    }
    counts.push({ table: t, mysql: rows.length });
    console.log(`${t.padEnd(13)} ${rows.length} rows${exists ? "" : " (no such table in MySQL)"}`);
  }
  for (const t of SERIAL)
    await pgc.query(`SELECT setval(pg_get_serial_sequence('${q(t)}', 'id'), COALESCE((SELECT MAX(id) FROM ${q(t)}), 0) + 1, false)`);
  await pgc.query("COMMIT");
} catch (error) {
  await pgc.query("ROLLBACK").catch(() => {});
  console.error(`\nStopped: ${error.message}`);
  await mysql.end();
  await pgc.end();
  process.exit(1);
}

// 3. count again on both sides
let ok = true;
console.log("\nCheck:");
for (const c of counts) {
  const { rows } = await pgc.query(`SELECT count(*)::int AS n FROM ${q(c.table)}`);
  const same = rows[0].n === c.mysql;
  ok &&= same;
  console.log(`${c.table.padEnd(13)} MySQL ${String(c.mysql).padStart(5)}  PostgreSQL ${String(rows[0].n).padStart(5)}  ${same ? "OK" : "DIFFERENT"}`);
}
await mysql.end();
await pgc.end();
console.log(ok ? "\nEvery row was copied." : "\nSome tables differ: look at them before using PostgreSQL.");
process.exit(ok ? 0 : 1);
