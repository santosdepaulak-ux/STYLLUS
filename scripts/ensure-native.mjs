import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "node_modules", ".pnpm");
if (!fs.existsSync(root)) process.exit(0);
if ((process.env.DATABASE_URL ?? "").startsWith("postgres")) process.exit(0);

const entries = fs.readdirSync(root).filter((name) => name.startsWith("better-sqlite3@"));
for (const entry of entries) {
  const dir = path.join(root, entry, "node_modules", "better-sqlite3");
  const binding = path.join(dir, "build", "Release", "better_sqlite3.node");
  const prebuild = path.join(dir, "prebuilds", `${process.platform}-${process.arch}.node`);
  if (fs.existsSync(binding) || fs.existsSync(prebuild)) continue;
  const result = spawnSync("npm", ["run", "install"], {
    cwd: dir,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.warn(`Could not rebuild ${entry}; continuing.`);
  }
}
