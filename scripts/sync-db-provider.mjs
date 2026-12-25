import fs from "node:fs";
import path from "node:path";

const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
const url = process.env.DATABASE_URL ?? "";
const provider = url.startsWith("postgres") ? "postgresql" : "sqlite";
const schema = fs.readFileSync(schemaPath, "utf8");
const next = schema.replace(/provider = "(sqlite|postgresql)"/, `provider = "${provider}"`);

if (next !== schema) {
  fs.writeFileSync(schemaPath, next);
  console.log(`Prisma provider set to ${provider}`);
} else {
  console.log(`Prisma provider already ${provider}`);
}
