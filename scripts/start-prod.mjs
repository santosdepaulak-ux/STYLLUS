import { spawn, spawnSync } from "node:child_process";

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit", env: process.env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

if (!process.env.AUTH_SECRET) {
  console.error("AUTH_SECRET is not set");
  process.exit(1);
}

if (!process.env.AUTH_TRUST_HOST) process.env.AUTH_TRUST_HOST = "true";

run("node", ["scripts/prepare-db.mjs"]);

const port = process.env.PORT || "3000";
const child = spawn(
  "pnpm",
  ["exec", "next", "start", "-H", "0.0.0.0", "-p", port],
  { stdio: "inherit", env: process.env },
);

const REMINDER_INTERVAL_MS = 5 * 60 * 1000;
const cronSecret = process.env.CRON_SECRET || process.env.AUTH_SECRET;

async function runReminders() {
  try {
    await fetch(`http://127.0.0.1:${port}/api/cron/reminders`, {
      method: "POST",
      headers: { "x-cron-secret": cronSecret },
    });
  } catch (error) {
    console.error("Falha ao enviar lembretes:", error instanceof Error ? error.message : error);
  }
}

setTimeout(() => {
  void runReminders();
  setInterval(() => void runReminders(), REMINDER_INTERVAL_MS).unref();
}, 60 * 1000).unref();

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    if (!child.killed) child.kill(signal);
  });
}

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 1);
});
