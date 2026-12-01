import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@/generated/prisma/client";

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
    max: hosted ? 5 : 10, // Vercel runs several copies of the app, each with a pool of its own
    // how long a visitor waits while the database is down. Not too short: under `next dev` the first compile keeps
    // the server busy for seconds, and a connection that was fine would be given up
    connectionTimeoutMillis: known ? 10_000 : 500,
    idleTimeoutMillis: 30_000,
  };
}

const create = () => new PrismaClient({ adapter: new PrismaPg(pool()), transactionOptions: { maxWait: 8000, timeout: 15000 } });

// One client across hot reloads. After `prisma generate` changed the models or their fields (a new column), or
// DATABASE_URL was changed in .env, a running `next dev` would keep the old client, which does not know them
// ("Unknown field"): it is made again when what it was made for changes.
const fields = Object.entries(Prisma)
  .filter(([name]) => name.endsWith("ScalarFieldEnum"))
  .map(([name, list]) => `${name}=${Object.values(list as Record<string, string>).join(",")}`)
  .join(";");
const MODELS = `postgresql:${Object.values(Prisma.ModelName).join(",")}:${fields}:${process.env.DATABASE_URL ?? ""}`;
const store = globalThis as unknown as { prisma?: PrismaClient; prismaModels?: string };
if (store.prisma && store.prismaModels !== MODELS) {
  void store.prisma.$disconnect().catch(() => {});
  store.prisma = undefined;
}
store.prismaModels = MODELS;
export const db = (store.prisma ??= create());
