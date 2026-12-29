import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const PLATFORM_COOKIE = "platform_session";
const SESSION_MS = 12 * 60 * 60 * 1000;

export function platformConfigured(): boolean {
  return (process.env.PLATFORM_ADMIN_PASSWORD ?? "").length >= 8 && Boolean(process.env.AUTH_SECRET);
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export function platformPasswordMatches(candidate: string): boolean {
  if (!platformConfigured()) return false;
  return timingSafeEqual(digest(candidate), digest(process.env.PLATFORM_ADMIN_PASSWORD ?? ""));
}

function sign(expires: string): string {
  return createHmac("sha256", `${process.env.AUTH_SECRET}:${process.env.PLATFORM_ADMIN_PASSWORD}`)
    .update(`platform:${expires}`)
    .digest("hex");
}

export async function startPlatformSession() {
  const expires = String(Date.now() + SESSION_MS);
  (await cookies()).set(PLATFORM_COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export async function endPlatformSession() {
  (await cookies()).delete(PLATFORM_COOKIE);
}

export async function isPlatformAdmin(): Promise<boolean> {
  if (!platformConfigured()) return false;
  const value = (await cookies()).get(PLATFORM_COOKIE)?.value ?? "";
  const [expires = "", signature = ""] = value.split(".");
  if (!/^\d+$/.test(expires) || Number(expires) < Date.now()) return false;
  return timingSafeEqual(digest(signature), digest(sign(expires)));
}

const attempts = new Map<string, { count: number; resetAt: number }>();

export function tooManyAttempts(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    if (attempts.size > 5000) attempts.clear();
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > limit;
}
