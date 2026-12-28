import { formatMinutes } from "@/lib/datetime";
import { isClosedWeekday } from "@/lib/slots";

export type ShopAddress = {
  street: string;
  number: string;
  district: string;
  city: string;
  state: string;
  zip: string;
};

const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function formatZip(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

export function formatAddress(address: ShopAddress): string {
  const street = [address.street.trim(), address.number.trim()].filter(Boolean).join(", ");
  const city = [address.city.trim(), address.state.trim().toUpperCase()].filter(Boolean).join(" - ");
  const zip = address.zip.replace(/\D/g, "").length === 8 ? formatZip(address.zip) : "";
  const parts = [street, address.district.trim(), city, zip].filter(Boolean);
  return parts.join(", ");
}

export function hasMappableAddress(address: ShopAddress): boolean {
  return Boolean(address.street.trim() && address.city.trim());
}

export function mapEmbedUrl(address: ShopAddress): string | null {
  if (!hasMappableAddress(address)) return null;
  return `https://www.google.com/maps?q=${encodeURIComponent(formatAddress(address))}&z=16&output=embed`;
}

export function mapLinkUrl(address: ShopAddress): string | null {
  if (!hasMappableAddress(address)) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(formatAddress(address))}`;
}

export function instagramUrl(value: string): string | null {
  const raw = value.trim();
  if (!raw) return null;
  const fromUrl = raw.match(/^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|instagr\.am)\/([A-Za-z0-9._]+)/i);
  const handle = fromUrl ? fromUrl[1] : raw.replace(/^@/, "");
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) return null;
  return `https://instagram.com/${handle}`;
}

export function instagramHandle(value: string): string | null {
  const url = instagramUrl(value);
  return url ? `@${url.split("/").pop()}` : null;
}

export function weeklyHours(openMin: number, closeMin: number, closedWeekdays: string) {
  return WEEK_ORDER.map((day) => ({
    day: WEEKDAY_SHORT[day],
    closed: isClosedWeekday(day, closedWeekdays),
    text: isClosedWeekday(day, closedWeekdays) ? "Fechado" : `${formatMinutes(openMin)} às ${formatMinutes(closeMin)}`,
  }));
}
