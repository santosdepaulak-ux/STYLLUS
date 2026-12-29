import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type HairSize, type HairType } from "@prisma/client";

const require = createRequire(import.meta.url);

function createClient(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (url.startsWith("postgres")) {
    return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  }
  const { PrismaBetterSqlite3 } = require("@prisma/adapter-better-sqlite3") as typeof import("@prisma/adapter-better-sqlite3");
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url }) });
}

const prisma = createClient();

const SERVICES = [
  {
    slug: "cabelo",
    name: "Cabelo",
    priceCents: 3500,
    description: "Corte masculino com acabamento e finalização.",
    sortOrder: 1,
  },
  {
    slug: "cabelo-barba",
    name: "Cabelo + Barba",
    priceCents: 4500,
    description: "Corte completo com desenho e alinhamento da barba.",
    sortOrder: 2,
  },
  {
    slug: "cabelo-sobrancelha",
    name: "Cabelo + Sobrancelha",
    priceCents: 4500,
    description: "Corte masculino com design de sobrancelha.",
    sortOrder: 3,
  },
  {
    slug: "cabelo-barba-sobrancelha",
    name: "Cabelo + Barba + Sobrancelha",
    priceCents: 5000,
    description: "O combo completo: corte, barba e sobrancelha.",
    sortOrder: 4,
  },
];

type SeedHaircut = {
  name: string;
  hairType: HairType;
  size: HairSize;
  imageUrl: string;
  description: string;
  tags: string;
};

const HAIRCUTS: SeedHaircut[] = [
  { name: "Black Power", hairType: "CRESPO", size: "GRANDE", imageUrl: "/haircuts/black-power.jpg", description: "Afro arredondado e volumoso, com fios crespos soltos e contorno limpo.", tags: "crespo,volume,black power,natural,grande" },
  { name: "Twist Curto", hairType: "CRESPO", size: "MEDIO", imageUrl: "/haircuts/twist-curto.jpg", description: "Twists de dois fios em comprimento médio, com definição e laterais alinhadas.", tags: "crespo,twist,medio" },
  { name: "Dreads Curtas", hairType: "CRESPO", size: "MEDIO", imageUrl: "/haircuts/dreads-curtas.jpg", description: "Dreadlocks curtos, na altura dos ombros, com manutenção e desenho.", tags: "crespo,dreads,medio" },
  { name: "Buzz Cut Crespo", hairType: "CRESPO", size: "PEQUENO", imageUrl: "/haircuts/buzz-cut-crespo.jpg", description: "Máquina baixa e uniforme, mantendo a textura crespa bem curta.", tags: "crespo,buzz,maquina,pequeno" },
  { name: "High Top Fade", hairType: "CRESPO", size: "GRANDE", imageUrl: "/haircuts/high-top-fade.jpg", description: "Topo crespo alto e reto, com laterais raspadas em degradê.", tags: "crespo,high top,fade,degrade,grande" },
  { name: "Afro Freestyle", hairType: "CRESPO", size: "GRANDE", imageUrl: "/haircuts/afro-freestyle.jpg", description: "Afro volumoso com desenho livre nas laterais.", tags: "crespo,afro,freestyle,grande" },
  { name: "Crespo Navalhado", hairType: "CRESPO", size: "PEQUENO", imageUrl: "/haircuts/crespo-navalhado.jpg", description: "Crespo bem baixo, com navalha, fade e desenho no contorno.", tags: "crespo,navalhado,baixo,pequeno" },
  { name: "Crespo com Degradê", hairType: "CRESPO", size: "MEDIO", imageUrl: "/haircuts/crespo-com-degrade.jpg", description: "Topo crespo de comprimento médio e degradê limpo nas laterais.", tags: "crespo,degrade,fade,medio" },
  { name: "Social Clássico", hairType: "LISO", size: "PEQUENO", imageUrl: "/haircuts/social-classico.jpg", description: "Corte social curto, alinhado, com laterais baixas e topo disciplinado.", tags: "liso,social,classico,pequeno" },
  { name: "Side Part", hairType: "LISO", size: "MEDIO", imageUrl: "/haircuts/side-part.jpg", description: "Risco lateral marcado, topo médio penteado para o lado e laterais curtas.", tags: "liso,side part,risco,medio" },
  { name: "Buzz Cut Liso", hairType: "LISO", size: "PEQUENO", imageUrl: "/haircuts/buzz-cut-liso.jpg", description: "Máquina baixa e uniforme em todo o cabelo liso.", tags: "liso,buzz,maquina,pequeno" },
  { name: "Pompadour", hairType: "LISO", size: "GRANDE", imageUrl: "/haircuts/pompadour.jpg", description: "Volume frontal alto, penteado para cima e para trás, com laterais curtas.", tags: "liso,pompadour,volume,grande" },
  { name: "Franja Reta", hairType: "LISO", size: "MEDIO", imageUrl: "/haircuts/franja-reta.jpg", description: "Franja reta na testa, fio liso de comprimento médio e caimento controlado.", tags: "liso,franja,reto,medio" },
  { name: "Slick Back", hairType: "LISO", size: "MEDIO", imageUrl: "/haircuts/slick-back.jpg", description: "Cabelo liso de comprimento médio penteado para trás, com acabamento definido.", tags: "liso,slick back,medio" },
  { name: "Corte Militar", hairType: "LISO", size: "PEQUENO", imageUrl: "/haircuts/corte-militar.jpg", description: "Laterais bem curtas e topo liso baixo, com linha reta e visual disciplinado.", tags: "liso,militar,curto,pequeno" },
  { name: "Executivo", hairType: "LISO", size: "MEDIO", imageUrl: "/haircuts/executivo.jpg", description: "Visual social de comprimento médio, discreto, com laterais limpas.", tags: "liso,executivo,social,medio" },
  { name: "Textured Crop", hairType: "ONDULADO", size: "PEQUENO", imageUrl: "/haircuts/textured-crop.jpg", description: "Crop curto e desfiado, com onda natural e franja irregular para a frente.", tags: "ondulado,crop,textura,pequeno" },
  { name: "Quiff Ondulado", hairType: "ONDULADO", size: "GRANDE", imageUrl: "/haircuts/quiff-ondulado.jpg", description: "Quiff com volume alto e onda natural, laterais mais curtas.", tags: "ondulado,quiff,volume,grande" },
  { name: "French Crop", hairType: "ONDULADO", size: "PEQUENO", imageUrl: "/haircuts/french-crop.jpg", description: "Topo curto ondulado, franja reta para a frente e laterais em degradê.", tags: "ondulado,french crop,franja,pequeno" },
  { name: "Medium Flow", hairType: "ONDULADO", size: "GRANDE", imageUrl: "/haircuts/medium-flow.jpg", description: "Comprimento maior, com ondas soltas e caimento natural até a orelha.", tags: "ondulado,flow,grande" },
  { name: "Side Sweep", hairType: "ONDULADO", size: "MEDIO", imageUrl: "/haircuts/side-sweep.jpg", description: "Ondas médias levadas para o lado, com leveza e laterais contidas.", tags: "ondulado,side sweep,medio" },
  { name: "Messy Ondulado", hairType: "ONDULADO", size: "MEDIO", imageUrl: "/haircuts/messy-ondulado.jpg", description: "Comprimento médio desalinhado de propósito, com textura e movimento.", tags: "ondulado,messy,textura,medio" },
  { name: "Mullet Moderno", hairType: "ONDULADO", size: "GRANDE", imageUrl: "/haircuts/mullet-moderno.jpg", description: "Laterais curtas e nuca ondulada mais longa, no mullet atualizado.", tags: "ondulado,mullet,moderno,grande" },
  { name: "Híbrido Texturizado", hairType: "ONDULADO", size: "MEDIO", imageUrl: "/haircuts/hibrido-texturizado.jpg", description: "Degradê nas laterais e topo ondulado de comprimento médio, com textura.", tags: "ondulado,hibrido,textura,degrade,medio" },
  { name: "Cacheado com Fade", hairType: "CACHEADO", size: "MEDIO", imageUrl: "/haircuts/cacheado-com-fade.jpg", description: "Cachos médios no topo e fade nas laterais.", tags: "cacheado,fade,degrade,medio" },
  { name: "Curly Top", hairType: "CACHEADO", size: "GRANDE", imageUrl: "/haircuts/curly-top.jpg", description: "Topo cacheado volumoso e alto, com laterais bem contidas.", tags: "cacheado,curly,volume,grande" },
  { name: "Cacheado Longo", hairType: "CACHEADO", size: "GRANDE", imageUrl: "/haircuts/cacheado-longo.jpg", description: "Cachos longos, abaixo da orelha, com formato e definição.", tags: "cacheado,longo,grande" },
  { name: "Undercut Cacheado", hairType: "CACHEADO", size: "MEDIO", imageUrl: "/haircuts/undercut-cacheado.jpg", description: "Laterais raspadas em linha marcada e cachos médios no topo.", tags: "cacheado,undercut,medio" },
  { name: "Cacheado com Franja", hairType: "CACHEADO", size: "MEDIO", imageUrl: "/haircuts/cacheado-com-franja.jpg", description: "Franja de cachos médios caindo na testa, com movimento natural.", tags: "cacheado,franja,medio" },
  { name: "Moisés Cacheado", hairType: "CACHEADO", size: "PEQUENO", imageUrl: "/haircuts/moises-cacheado.jpg", description: "Laterais curtas e topo cacheado baixo, no estilo curto.", tags: "cacheado,moises,curto,pequeno" },
  { name: "Cacheado Texturizado", hairType: "CACHEADO", size: "PEQUENO", imageUrl: "/haircuts/cacheado-texturizado.jpg", description: "Cachos curtos com textura, definição e laterais limpas.", tags: "cacheado,textura,curto,pequeno" },
  { name: "Cacheado Navalhado", hairType: "CACHEADO", size: "PEQUENO", imageUrl: "/haircuts/cacheado-navalhado.jpg", description: "Cacheado baixo no topo, com navalha, fade e desenho lateral.", tags: "cacheado,navalhado,degrade,pequeno" },
];

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function writeFallback(slug: string, name: string) {
  const dir = path.join(process.cwd(), "public", "haircuts");
  fs.mkdirSync(dir, { recursive: true });
  const safe = name.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800" role="img" aria-label="${safe}">
  <rect width="600" height="800" fill="#ffffff"/>
  <rect x="24" y="24" width="552" height="752" rx="28" fill="#f4f4f5" stroke="#0a0a0a" stroke-width="2"/>
  <circle cx="300" cy="300" r="92" fill="none" stroke="#1d4ed8" stroke-width="3"/>
  <circle cx="300" cy="300" r="78" fill="none" stroke="#dc2626" stroke-width="1.5"/>
  <text x="300" y="318" text-anchor="middle" font-family="Georgia, serif" font-size="54" fill="#0a0a0a">SM</text>
  <text x="300" y="460" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" fill="#0a0a0a">${safe}</text>
  <text x="300" y="510" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="#52525b">SUA MARCA</text>
</svg>`;
  fs.writeFileSync(path.join(dir, `${slug}.svg`), svg);
}

async function main() {
  await prisma.shop.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      slug: "demo",
      name: "SUA MARCA",
      ownerName: "Administrador",
      ownerPhone: "5544999990001",
      status: "ACTIVE",
    },
  });

  for (const service of SERVICES) {
    await prisma.service.upsert({
      where: { shopId_slug: { shopId: "default", slug: service.slug } },
      update: {},
      create: {
        ...service,
        durationMin: 60,
        active: true,
      },
    });
  }

  const brandedServices = await prisma.service.findMany({
    where: { shopId: "default", description: { contains: "STYLLUS" } },
    select: { id: true, description: true },
  });
  for (const service of brandedServices) {
    await prisma.service.update({
      where: { id: service.id },
      data: {
        description: service.description
          .replaceAll(" da STYLLUS", "")
          .replaceAll("STYLLUS BARBEARIA", "SUA MARCA")
          .replaceAll("STYLLUS", "SUA MARCA"),
      },
    });
  }

  const existingAdmin = await prisma.user.findUnique({ where: { shopId_phone: { shopId: "default", phone: "5544999990001" } } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: "Administrador",
        phone: "5544999990001",
        username: "admin",
        pinHash: await bcrypt.hash("0000", 10),
        role: "ADMIN",
      },
    });
  } else {
    await prisma.user.update({
      where: { id: existingAdmin.id },
      data: {
        name: "Administrador",
        username: "admin",
        role: "ADMIN",
      },
    });
  }

  await prisma.setting.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      openMin: 480,
      closeMin: 1260,
      slotMin: 60,
      closedWeekdays: "0",
      cancelCutoffMin: 120,
    },
  });

  if (process.env.DATABASE_URL?.startsWith("postgres")) {
    await prisma.$executeRawUnsafe(
      `SELECT setval(pg_get_serial_sequence('"Setting"', 'id'), COALESCE((SELECT MAX(id) FROM "Setting"), 0) + 1, false)`,
    );
  }

  let order = 1;
  for (const haircut of HAIRCUTS) {
    const slug = slugify(haircut.name);
    writeFallback(slug, haircut.name);
    await prisma.haircut.upsert({
      where: { shopId_slug: { shopId: "default", slug } },
      update: {
        name: haircut.name,
        hairType: haircut.hairType,
        size: haircut.size,
        imageUrl: haircut.imageUrl,
        fallbackUrl: `/haircuts/${slug}.svg`,
        description: haircut.description,
        tags: haircut.tags,
        active: true,
        sortOrder: order,
      },
      create: {
        name: haircut.name,
        slug,
        hairType: haircut.hairType,
        size: haircut.size,
        imageUrl: haircut.imageUrl,
        fallbackUrl: `/haircuts/${slug}.svg`,
        description: haircut.description,
        tags: haircut.tags,
        active: true,
        sortOrder: order,
      },
    });
    order += 1;
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
