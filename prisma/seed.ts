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
    description: "O combo completo da STYLLUS: corte, barba e sobrancelha.",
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

const PHOTOS = [
  "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1585747860715-2ba37e788b70?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1493256338651-d82f7acb2b38?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1605497788044-5a32c7078486?auto=format&fit=crop&w=800&q=80",
];

const HAIRCUTS: SeedHaircut[] = [
  { name: "Black Power", hairType: "CRESPO", size: "GRANDE", imageUrl: PHOTOS[0], description: "Volume natural valorizado, com contorno limpo nas laterais.", tags: "crespo,volume,black power,natural" },
  { name: "Twist Curto", hairType: "CRESPO", size: "MEDIO", imageUrl: PHOTOS[1], description: "Twists curtos com definição e acabamento preciso.", tags: "crespo,twist,curto" },
  { name: "Dreads Curtas", hairType: "CRESPO", size: "MEDIO", imageUrl: PHOTOS[2], description: "Dreads curtas com manutenção e desenho nas laterais.", tags: "crespo,dreads,curto" },
  { name: "Buzz Cut Crespo", hairType: "CRESPO", size: "PEQUENO", imageUrl: PHOTOS[3], description: "Máquina uniforme no crespo, prática e marcada.", tags: "crespo,buzz,maquina,pequeno" },
  { name: "High Top Fade", hairType: "CRESPO", size: "GRANDE", imageUrl: PHOTOS[4], description: "Topo alto com degradê nas laterais.", tags: "crespo,high top,fade,degrade" },
  { name: "Afro Freestyle", hairType: "CRESPO", size: "GRANDE", imageUrl: PHOTOS[5], description: "Afro com desenho livre e personalidade.", tags: "crespo,afro,freestyle" },
  { name: "Crespo Navalhado", hairType: "CRESPO", size: "PEQUENO", imageUrl: PHOTOS[6], description: "Crespo baixo com navalha e contorno afiado.", tags: "crespo,navalhado,baixo" },
  { name: "Crespo com Degradê", hairType: "CRESPO", size: "MEDIO", imageUrl: PHOTOS[7], description: "Crespo com degradê limpo e transição suave.", tags: "crespo,degrade,fade" },
  { name: "Social Clássico", hairType: "LISO", size: "PEQUENO", imageUrl: PHOTOS[1], description: "Corte social clássico, alinhado para o dia a dia.", tags: "liso,social,classico" },
  { name: "Side Part", hairType: "LISO", size: "MEDIO", imageUrl: PHOTOS[2], description: "Risco lateral marcado com laterais bem feitas.", tags: "liso,side part,risco" },
  { name: "Buzz Cut Liso", hairType: "LISO", size: "PEQUENO", imageUrl: PHOTOS[3], description: "Máquina baixa e uniforme no cabelo liso.", tags: "liso,buzz,maquina" },
  { name: "Pompadour", hairType: "LISO", size: "GRANDE", imageUrl: PHOTOS[4], description: "Volume no topo penteado para trás, laterais curtas.", tags: "liso,pompadour,volume" },
  { name: "Franja Reta", hairType: "LISO", size: "MEDIO", imageUrl: PHOTOS[5], description: "Franja reta com caimento controlado.", tags: "liso,franja,reto" },
  { name: "Slick Back", hairType: "LISO", size: "MEDIO", imageUrl: PHOTOS[6], description: "Cabelo penteado para trás com brilho e definição.", tags: "liso,slick back" },
  { name: "Corte Militar", hairType: "LISO", size: "PEQUENO", imageUrl: PHOTOS[7], description: "Laterais bem curtas e topo disciplinado.", tags: "liso,militar,curto" },
  { name: "Executivo", hairType: "LISO", size: "MEDIO", imageUrl: PHOTOS[0], description: "Visual executivo, discreto e bem acabado.", tags: "liso,executivo,social" },
  { name: "Textured Crop", hairType: "ONDULADO", size: "PEQUENO", imageUrl: PHOTOS[2], description: "Topo texturizado e curto, com movimento.", tags: "ondulado,crop,textura" },
  { name: "Quiff Ondulado", hairType: "ONDULADO", size: "GRANDE", imageUrl: PHOTOS[3], description: "Quiff com volume e onda natural.", tags: "ondulado,quiff,volume" },
  { name: "French Crop", hairType: "ONDULADO", size: "PEQUENO", imageUrl: PHOTOS[4], description: "French crop com franja curta e laterais limpas.", tags: "ondulado,french crop,franja" },
  { name: "Medium Flow", hairType: "ONDULADO", size: "GRANDE", imageUrl: PHOTOS[5], description: "Comprimento médio com caimento natural.", tags: "ondulado,flow,medio" },
  { name: "Side Sweep", hairType: "ONDULADO", size: "MEDIO", imageUrl: PHOTOS[6], description: "Onda levada para o lado, com leveza.", tags: "ondulado,side sweep" },
  { name: "Messy Ondulado", hairType: "ONDULADO", size: "MEDIO", imageUrl: PHOTOS[7], description: "Visual desalinhado de propósito, com textura.", tags: "ondulado,messy,textura" },
  { name: "Mullet Moderno", hairType: "ONDULADO", size: "GRANDE", imageUrl: PHOTOS[0], description: "Mullet atualizado, com nuca mais longa e topo leve.", tags: "ondulado,mullet,moderno" },
  { name: "Híbrido Texturizado", hairType: "ONDULADO", size: "MEDIO", imageUrl: PHOTOS[1], description: "Mistura de degradê com topo texturizado.", tags: "ondulado,hibrido,textura,degrade" },
  { name: "Cacheado com Fade", hairType: "CACHEADO", size: "MEDIO", imageUrl: PHOTOS[3], description: "Cachos no topo e fade nas laterais.", tags: "cacheado,fade,degrade" },
  { name: "Curly Top", hairType: "CACHEADO", size: "GRANDE", imageUrl: PHOTOS[4], description: "Topo cacheado volumoso com laterais contidas.", tags: "cacheado,curly,volume" },
  { name: "Cacheado Longo", hairType: "CACHEADO", size: "GRANDE", imageUrl: PHOTOS[5], description: "Cachos longos com formato e definição.", tags: "cacheado,longo" },
  { name: "Undercut Cacheado", hairType: "CACHEADO", size: "MEDIO", imageUrl: PHOTOS[6], description: "Undercut com contraste entre laterais e cachos.", tags: "cacheado,undercut" },
  { name: "Cacheado com Franja", hairType: "CACHEADO", size: "MEDIO", imageUrl: PHOTOS[7], description: "Franja cacheada com movimento natural.", tags: "cacheado,franja" },
  { name: "Moisés Cacheado", hairType: "CACHEADO", size: "PEQUENO", imageUrl: PHOTOS[0], description: "Laterais curtas e topo cacheado mais baixo.", tags: "cacheado,moises,curto" },
  { name: "Cacheado Texturizado", hairType: "CACHEADO", size: "PEQUENO", imageUrl: PHOTOS[1], description: "Cachos curtos com textura e definição.", tags: "cacheado,textura,curto" },
  { name: "Cacheado Navalhado", hairType: "CACHEADO", size: "PEQUENO", imageUrl: PHOTOS[2], description: "Cacheado baixo com navalha e desenho.", tags: "cacheado,navalhado,degrade" },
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
  <rect width="600" height="800" fill="#141416"/>
  <rect x="24" y="24" width="552" height="752" rx="28" fill="#1C1C1F" stroke="#C8A24A" stroke-width="2"/>
  <circle cx="300" cy="300" r="92" fill="none" stroke="#C8A24A" stroke-width="3"/>
  <text x="300" y="318" text-anchor="middle" font-family="Georgia, serif" font-size="54" fill="#E8CD8A">SB</text>
  <text x="300" y="460" text-anchor="middle" font-family="Arial, sans-serif" font-size="32" fill="#F5F3EF">${safe}</text>
  <text x="300" y="510" text-anchor="middle" font-family="Arial, sans-serif" font-size="18" fill="#9A958C">STYLLUS BARBEARIA</text>
</svg>`;
  fs.writeFileSync(path.join(dir, `${slug}.svg`), svg);
}

async function main() {
  for (const service of SERVICES) {
    await prisma.service.upsert({
      where: { slug: service.slug },
      update: {
        name: service.name,
        priceCents: service.priceCents,
        durationMin: 60,
        description: service.description,
        active: true,
        sortOrder: service.sortOrder,
      },
      create: {
        ...service,
        durationMin: 60,
        active: true,
      },
    });
  }

  const existingAdmin = await prisma.user.findUnique({ where: { phone: "5544999990001" } });
  if (!existingAdmin) {
    await prisma.user.create({
      data: {
        name: "Administrador STYLLUS",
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
        name: "Administrador STYLLUS",
        username: "admin",
        role: "ADMIN",
      },
    });
  }

  await prisma.setting.upsert({
    where: { id: 1 },
    update: {
      openMin: 480,
      closeMin: 1260,
      slotMin: 60,
      closedWeekdays: "0",
      cancelCutoffMin: 120,
    },
    create: {
      id: 1,
      openMin: 480,
      closeMin: 1260,
      slotMin: 60,
      closedWeekdays: "0",
      cancelCutoffMin: 120,
    },
  });

  let order = 1;
  for (const haircut of HAIRCUTS) {
    const slug = slugify(haircut.name);
    writeFallback(slug, haircut.name);
    await prisma.haircut.upsert({
      where: { slug },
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
