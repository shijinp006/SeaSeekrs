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
    connectionTimeoutMillis: hosted ? 8000 : known ? 3000 : 500, // how long a visitor waits while the database is down
    idleTimeoutMillis: 30_000,
  };
}

const create = () => new PrismaClient({ adapter: new PrismaPg(pool()), transactionOptions: { maxWait: 8000, timeout: 15000 } });

// One client across hot reloads. After `prisma generate` changed the models (or the database it is for), a running
// `next dev` would keep the old client: it is made again when what it was made for changes.
const MODELS = `postgresql:${Object.values(Prisma.ModelName).join(",")}`;
const store = globalThis as unknown as { prisma?: PrismaClient; prismaModels?: string };
if (store.prisma && store.prismaModels !== MODELS) {
  void store.prisma.$disconnect().catch(() => {});
  store.prisma = undefined;
}
store.prismaModels = MODELS;
export const db = (store.prisma ??= create());
