import pg from "pg";

const UNIQUES = [
  ["Appointment", ["shopId", "slotKey"]],
  ["BlockedSlot", ["shopId", "date", "startMin"]],
  ["DayOff", ["shopId", "date"]],
  ["Haircut", ["shopId", "slug"]],
  ["PushSubscription", ["shopId", "endpoint"]],
  ["Service", ["shopId", "slug"]],
  ["Setting", ["shopId"]],
  ["User", ["shopId", "phone"]],
  ["User", ["shopId", "username"]],
];

// Moves a database created before barbershops existed onto the per-shop
// unique keys without dropping any rows.
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const { rows } = await client.query(`
    SELECT
      to_regclass('public."User"') IS NOT NULL AS has_users,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'User' AND column_name = 'shopId'
      ) AS has_shop
  `);
  if (rows[0].has_users && !rows[0].has_shop) {
    await client.query("BEGIN");
    for (const table of new Set(UNIQUES.map(([table]) => table))) {
      await client.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "shopId" TEXT NOT NULL DEFAULT 'default'`);
    }
    for (const [table, columns] of UNIQUES) {
      const list = columns.map((column) => `"${column}"`).join(", ");
      await client.query(`CREATE UNIQUE INDEX IF NOT EXISTS "${table}_${columns.join("_")}_key" ON "${table}" (${list})`);
    }
    await client.query("COMMIT");
    console.log("Prepared existing data for multiple barbershops");
  }
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
