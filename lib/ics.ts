import { formatMinutes, zonedStart } from "@/lib/datetime";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function toICSDate(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export function buildAppointmentICS(input: {
  id: string;
  dateISO: string;
  startMin: number;
  endMin: number;
  serviceName: string;
  clientName: string;
  shopName?: string;
}): string {
  const start = zonedStart(input.dateISO, input.startMin);
  const end = zonedStart(input.dateISO, input.endMin);
  const stamp = toICSDate(new Date());
  const shopName = (input.shopName || "SUA MARCA").replace(/[\r\n,;]/g, " ");
  const summary = `${shopName} — ${input.serviceName}`;
  const description = `Agendamento de ${input.clientName} às ${formatMinutes(input.startMin)}.`;

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//SUA MARCA//Agendamento//PT",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.id}@styllus-barbearia`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toICSDate(start)}`,
    `DTEND:${toICSDate(end)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${shopName}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
