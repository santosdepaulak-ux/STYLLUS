export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

export function nationalDigits(value: string): string {
  let digits = digitsOnly(value);
  if (digits.startsWith("55") && digits.length >= 12) {
    digits = digits.slice(2);
  }
  return digits.slice(0, 11);
}

export function normalizePhone(value: string): string | null {
  const national = nationalDigits(value);
  if (national.length !== 10 && national.length !== 11) return null;
  if (national.length === 11 && national[2] !== "9") return null;
  return `55${national}`;
}

export function formatPhone(stored: string): string {
  const national = stored.startsWith("55") ? stored.slice(2) : stored;
  const ddd = national.slice(0, 2);
  const rest = national.slice(2);
  if (rest.length === 9) {
    return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
  }
  if (rest.length === 8) {
    return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
  }
  return stored;
}

export function maskPhoneInput(value: string): string {
  const national = nationalDigits(value);
  if (national.length === 0) return "";
  if (national.length <= 2) return `(${national}`;
  const ddd = national.slice(0, 2);
  const rest = national.slice(2);
  if (rest.length <= 4) return `(${ddd}) ${rest}`;
  if (national.length <= 10) {
    return `(${ddd}) ${rest.slice(0, 4)}-${rest.slice(4)}`;
  }
  return `(${ddd}) ${rest.slice(0, 5)}-${rest.slice(5)}`;
}

export function telHref(stored: string): string {
  return `tel:+${stored}`;
}

export function whatsappHref(stored: string, message?: string): string {
  const base = `https://wa.me/${stored}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
