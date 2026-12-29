import { createRequire } from "node:module";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { resolveShopId } from "@/lib/tenant-context";

const require = createRequire(import.meta.url);
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient; scopedPrisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  const url = process.env.DATABASE_URL || "file:./prisma/build.db";

  if (url.startsWith("postgres")) {
    const adapter = new PrismaPg({ connectionString: url });
    return new PrismaClient({ adapter });
  }

  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3") as typeof import("@prisma/adapter-better-sqlite3");
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

function getBaseClient(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = createPrismaClient();
  }
  return globalForPrisma.prisma;
}

const shopIds = new Map<string, string>();

async function lookupShopId(slug: string): Promise<string | null> {
  const cached = shopIds.get(slug);
  if (cached) return cached;
  const shop = await getBaseClient().shop.findUnique({ where: { slug }, select: { id: true } });
  if (!shop) return null;
  shopIds.set(slug, shop.id);
  return shop.id;
}

export function currentShopId(): Promise<string> {
  return resolveShopId(lookupShopId);
}

type Args = Record<string, unknown>;
const asArgs = (value: unknown): Args => (value && typeof value === "object" ? (value as Args) : {});

const WHERE_OPS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "update",
  "updateMany",
  "updateManyAndReturn",
  "upsert",
  "delete",
  "deleteMany",
  "count",
  "aggregate",
  "groupBy",
]);

function scopeArgs(model: string, operation: string, raw: unknown, shopId: string): Args {
  const args: Args = { ...asArgs(raw) };
  if (WHERE_OPS.has(operation)) {
    const where = { ...asArgs(args.where) };
    if (model === "Setting" && where.id === 1) delete where.id;
    args.where = { ...where, shopId };
  }
  const stamp = (data: unknown): Args => {
    const next = { ...asArgs(data) };
    if (model === "Setting") delete next.id;
    return { ...next, shopId };
  };
  if (operation === "create") args.data = stamp(args.data);
  if (operation === "createMany" || operation === "createManyAndReturn") {
    args.data = Array.isArray(args.data) ? args.data.map(stamp) : stamp(args.data);
  }
  if (operation === "update" || operation === "updateMany" || operation === "updateManyAndReturn") {
    args.data = { ...asArgs(args.data), shopId };
  }
  if (operation === "upsert") {
    args.create = stamp(args.create);
    args.update = { ...asArgs(args.update), shopId };
  }
  return args;
}

function getScopedClient(): PrismaClient {
  if (!globalForPrisma.scopedPrisma) {
    const scoped = getBaseClient().$extends({
      query: {
        $allModels: {
          async $allOperations({ model, operation, args, query }) {
            if (model === "Shop") throw new Error("Use o cliente da plataforma para barbearias.");
            const shopId = await currentShopId();
            return query(scopeArgs(model, operation, args, shopId) as typeof args);
          },
        },
      },
    });
    globalForPrisma.scopedPrisma = scoped as unknown as PrismaClient;
  }
  return globalForPrisma.scopedPrisma;
}

function lazyClient(get: () => PrismaClient): PrismaClient {
  return new Proxy({} as PrismaClient, {
    get(_target, property, receiver) {
      const client = get();
      const value = Reflect.get(client, property, receiver);
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}

/** Every query on this client is limited to the current barbershop. */
export const prisma = lazyClient(getScopedClient);

/** Unscoped access. Only platform code, seeds and media serving may use it. */
export const platformDb = lazyClient(getBaseClient);
