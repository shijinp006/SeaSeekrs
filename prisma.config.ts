import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // migrations need a direct connection: Neon's pooled address (DATABASE_URL on Vercel) cannot run them, so its
  // unpooled one is used when there is one. The app itself always uses DATABASE_URL (src/lib/server/db.ts).
  datasource: { url: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL || "" },
});
