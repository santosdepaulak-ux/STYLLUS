import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const TIMEZONE = "America/Sao_Paulo";

const saoPauloDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const saoPauloTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIMEZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function todayISO(now: Date = new Date()): string {
  return saoPauloDate.format(now);
}

export function nowMinutes(now: Date = new Date()): number {
  const parts = saoPauloTime.formatToParts(now);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function dateOnly(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000Z`);
}

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function weekdayOfISO(isoDate: string): number {
  return dateOnly(isoDate).getUTCDay();
}

export function addDaysISO(isoDate: string, days: number): string {
  const date = dateOnly(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return toISODate(date);
}

export function monthBounds(year: number, monthIndex: number): { start: string; end: string } {
  const start = `${year}-${String(monthIndex + 1).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(year, monthIndex + 1, 0));
  return { start, end: toISODate(endDate) };
}

export function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function civilDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatLongDate(isoDate: string): string {
  const date = civilDate(isoDate);
  const weekday = format(date, "EEEE", { locale: ptBR });
  const day = format(date, "d", { locale: ptBR });
  const month = format(date, "MMMM", { locale: ptBR });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  return `${capitalized}, ${day} de ${month}`;
}

export function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  const date = new Date(year, monthIndex, 1);
  const label = format(date, "MMMM yyyy", { locale: ptBR });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function zonedStart(isoDate: string, startMin: number): Date {
  const hours = String(Math.floor(startMin / 60)).padStart(2, "0");
  const minutes = String(startMin % 60).padStart(2, "0");
  const utcGuess = new Date(`${isoDate}T${hours}:${minutes}:00.000Z`);
  const offset = timeZoneOffsetMs(utcGuess);
  return new Date(utcGuess.getTime() - offset);
}

function timeZoneOffsetMs(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIMEZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? "0");
  const asUtc = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  );
  return asUtc - date.getTime();
}

export function isPastDate(isoDate: string, now: Date = new Date()): boolean {
  return isoDate < todayISO(now);
}

export function isSlotStarted(isoDate: string, startMin: number, now: Date = new Date()): boolean {
  const today = todayISO(now);
  if (isoDate < today) return true;
  if (isoDate > today) return false;
  return startMin <= nowMinutes(now);
}
