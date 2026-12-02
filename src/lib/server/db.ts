import "server-only";
import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

// A hosted database has IPv4 and IPv6 addresses. Node tries one address for 250 ms, then moves on to the next. From a
// network without working IPv6, with the database ~250 ms away (Neon in us-east-1, seen from India or Dubai), a working
// IPv4 address was often given up just before it answered, and the connection then hung on an IPv6 address until it
// timed out: only some connections of a page got through ("timeout exceeded when trying to connect"). Each address
// now has 2 s to answer.
setDefaultAutoSelectFamilyAttemptTimeout(2_000);

/**
 * The PostgreSQL pool, from DATABASE_URL. Without one (the build of the Docker image) every query fails soon, and the
 * site shows its starting text.
 */
function pool() {
  const given = process.env.DATABASE_URL ?? "";
  const known = URL.canParse(given);
  const url = new URL(known ? given : "postgresql://localhost/none");
  // A hosted database (Neon, Supabase…) is reached over the internet: always encrypted, with a certificate that is
  // checked. Its own ?sslmode= wins; on this machine or in the private Docker network there is no TLS.
  const hosted = /[a-z]\.[a-z]/i.test(url.hostname) && url.hostname !== "host.docker.internal";
  const ssl = url.searchParams.has("sslmode") ? undefined : hosted ? { rejectUnauthorized: true } : false;
  return {
    connectionString: url.toString(),
    ...(ssl !== undefined && { ssl }),
    // Vercel runs several copies of the app, each with a pool of its own; one server (next dev, Docker) has room for more.
    // An admin page asks 6 to 8 things at once: with fewer connections, the others wait their turn.
    max: process.env.VERCEL ? 5 : 10,
    // how long a query waits for a connection (a free one, or a new one) before it fails. A hosted database far away
    // takes 2 to 3 s for each new connection, more while it wakes up (Neon), and under `next dev` the first compile
    // keeps the server busy for seconds: 10 s was not always enough
    connectionTimeoutMillis: known ? (hosted ? 25_000 : 10_000) : 500,
    // a new connection to a hosted database is slow: keep them open for the next page instead of after 30 s
    idleTimeoutMillis: hosted ? 5 * 60_000 : 30_000,
  };
}

const create = () => new PrismaClient({ adapter: new PrismaPg(pool()), transactionOptions: { maxWait: 8000, timeout: 15000 } });

// One client across hot reloads. After `prisma generate` changed the models or their fields (a new column), or
// DATABASE_URL or the pool settings above were changed, a running `next dev` would keep the old client, which does not
// know them ("Unknown field"): it is made again when what it was made for changes.
const fields = Object.entries(Prisma)
  .filter(([name]) => name.endsWith("ScalarFieldEnum"))
  .map(([name, list]) => `${name}=${Object.values(list as Record<string, string>).join(",")}`)
  .join(";");
const MODELS = `postgresql:${Object.values(Prisma.ModelName).join(",")}:${fields}:${JSON.stringify(pool())}`;
const store = globalThis as unknown as { prisma?: PrismaClient; prismaModels?: string };
if (store.prisma && store.prismaModels !== MODELS) {
  void store.prisma.$disconnect().catch(() => {});
  store.prisma = undefined;
}
store.prismaModels = MODELS;
export const db = (store.prisma ??= create());
