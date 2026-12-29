import { spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

if (!process.env.DATABASE_URL.startsWith("postgres")) {
  console.error("DATABASE_URL must be a PostgreSQL URL in production");
  process.exit(1);
}

run("node", ["scripts/sync-db-provider.mjs"]);
run("pnpm", ["exec", "prisma", "generate"]);
run("node", ["scripts/prepare-multi-shop.mjs"]);
run("pnpm", ["exec", "prisma", "db", "push"]);
run("pnpm", ["exec", "tsx", "prisma/seed.ts"]);
