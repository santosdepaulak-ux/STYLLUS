import fs from "node:fs/promises";
import path from "node:path";
import type { ActionResult } from "@/lib/utils";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 2 * 1024 * 1024;

export async function saveHaircutImage(file: File): Promise<ActionResult<string>> {
  if (!ALLOWED.has(file.type)) {
    return { ok: false, error: "Envie uma imagem JPG, PNG ou WEBP." };
  }
  if (file.size > MAX_BYTES) {
    return { ok: false, error: "A imagem deve ter no máximo 2 MB." };
  }

  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "haircuts";

  if (supabaseUrl && supabaseKey) {
    const endpoint = `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/${bucket}/${filename}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supabaseKey}`,
        "Content-Type": file.type,
        "x-upsert": "true",
      },
      body: buffer,
    });
    if (!response.ok) {
      return { ok: false, error: "Não foi possível enviar a imagem para o storage." };
    }
    return {
      ok: true,
      data: `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/${filename}`,
    };
  }

  const uploadsDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.writeFile(path.join(uploadsDir, filename), buffer);
  return { ok: true, data: `/uploads/${filename}` };
}
